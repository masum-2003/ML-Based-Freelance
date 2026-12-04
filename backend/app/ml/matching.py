"""
Job & talent matching (recommender system).

Hybrid content-based recommender:
  - TF-IDF over job posts and freelancer profiles (bio, tagline, skills, gigs,
    and the jobs they've won) → cosine similarity of free text
  - Soft skill overlap between a job's required skills and the freelancer
  - Historical success: similarity between this job and the jobs the freelancer
    was previously hired for (item-to-item collaborative signal)
  - Category experience and reputation (smoothed rating + hire rate)
"""

import math
from collections import Counter
from types import SimpleNamespace

from sklearn.feature_extraction.text import TfidfVectorizer

from app.ml.snapshot import Snapshot
from app.ml.text import normalize_category, parse_skills, soft_skill_overlap, tokenize

WEIGHTS = {"skills": 0.35, "text": 0.25, "history": 0.15, "category": 0.10, "reputation": 0.15}
MIN_RECOMMEND_SCORE = 20


def job_document(job: SimpleNamespace) -> str:
    skills = job.skills or ""
    return " ".join([job.title or "", job.title or "", job.description or "", skills, skills, job.category or ""])


class MatchingEngine:
    def __init__(self, snap: Snapshot) -> None:
        self.snap = snap
        self.jobs = list(snap.jobs.values())
        self.freelancers = [
            u for u in snap.users.values() if u.role == "freelancer" and u.fraud_label != "fraud"
        ]
        self.job_index = {j.id: i for i, j in enumerate(self.jobs)}
        self.freelancer_index = {u.id: i for i, u in enumerate(self.freelancers)}
        self._profile_tokens: dict[int, set[str]] = {}

        # Normalized skill -> how people actually wrote it ("seo" -> "SEO")
        self._display: dict[str, str] = {}
        for raw in [j.skills for j in self.jobs] + [u.skills for u in snap.users.values()]:
            for part in (raw or "").split(","):
                for skill in parse_skills(part):
                    self._display.setdefault(skill, part.strip())

        job_docs = [job_document(j) for j in self.jobs]
        freelancer_docs = [self.freelancer_document(u.id) for u in self.freelancers]
        corpus = job_docs + freelancer_docs

        self.vectorizer: TfidfVectorizer | None = None
        if any(tokenize(doc) for doc in corpus):
            self.vectorizer = TfidfVectorizer(
                stop_words="english",
                ngram_range=(1, 2),
                sublinear_tf=True,
                token_pattern=r"(?u)\b\w[\w+#]*\b",
            )
            matrix = self.vectorizer.fit_transform(corpus)
            self.job_matrix = matrix[: len(job_docs)]
            self.freelancer_matrix = matrix[len(job_docs):]

    # ── Documents & vectors ───────────────────────────────────────────────

    def freelancer_document(self, user_id: int) -> str:
        user = self.snap.users.get(user_id)
        if user is None:
            return ""
        parts = [user.tagline or "", user.bio or "", user.skills or "", user.skills or ""]
        for g in self.snap.gigs_by_user.get(user_id, []):
            parts += [g.title or "", g.description or "", g.category or ""]
        for job_id in self.snap.freelancer_stats(user_id).accepted_job_ids:
            job = self.snap.jobs.get(job_id)
            if job:
                parts += [job.title or "", job.skills or ""]
        return " ".join(parts)

    def profile_tokens(self, user_id: int) -> set[str]:
        if user_id not in self._profile_tokens:
            self._profile_tokens[user_id] = tokenize(self.freelancer_document(user_id))
        return self._profile_tokens[user_id]

    def _freelancer_vector(self, user_id: int):
        if user_id in self.freelancer_index:
            return self.freelancer_matrix[self.freelancer_index[user_id]]
        return self.vectorizer.transform([self.freelancer_document(user_id)])

    def _job_vector(self, job_id: int):
        if job_id in self.job_index:
            return self.job_matrix[self.job_index[job_id]]
        return self.vectorizer.transform([job_document(self.snap.jobs[job_id])])

    def text_similarity(self, text: str, job_id: int) -> float:
        """Cosine similarity between arbitrary text (e.g. a cover letter) and a job."""
        if self.vectorizer is None or not text:
            return 0.0
        vec = self.vectorizer.transform([text])
        return float(vec.multiply(self._job_vector(job_id)).sum())

    def _cosine(self, a, b) -> float:
        return float(a.multiply(b).sum())

    # ── Scoring ───────────────────────────────────────────────────────────

    def score(self, user_id: int, job_id: int) -> dict:
        snap = self.snap
        job = snap.jobs[job_id]
        user = snap.users[user_id]
        stats = snap.freelancer_stats(user_id)

        # Free-text similarity, squashed so that typical TF-IDF cosines (0.05–0.4) spread out
        raw_text = 0.0
        if self.vectorizer is not None:
            raw_text = self._cosine(self._freelancer_vector(user_id), self._job_vector(job_id))
        text_score = 1 - math.exp(-raw_text / 0.15)

        required = parse_skills(job.skills)
        skill_score, matched, missing = soft_skill_overlap(
            required, parse_skills(user.skills), self.profile_tokens(user_id)
        )
        if not required:
            skill_score = text_score

        # Similarity to jobs this freelancer was hired for before
        history_score = 0.0
        past_jobs = [jid for jid in stats.accepted_job_ids if jid != job_id and jid in snap.jobs]
        if past_jobs and self.vectorizer is not None:
            job_vec = self._job_vector(job_id)
            history_score = max(self._cosine(job_vec, self._job_vector(jid)) for jid in past_jobs)
            history_score = 1 - math.exp(-history_score / 0.2)

        category = normalize_category(job.category)
        if category and category in stats.categories:
            category_score = 1.0
        elif category and any(tokenize(category) & tokenize(c) for c in stats.categories):
            category_score = 0.5
        else:
            category_score = 0.0

        reputation = 0.6 * stats.rating_score + 0.4 * stats.acceptance_rate

        weights = dict(WEIGHTS)
        if not past_jobs:
            weights["text"] += weights.pop("history")
            history_score = 0.0
        components = {
            "skills": skill_score,
            "text": text_score,
            "history": history_score,
            "category": category_score,
            "reputation": reputation,
        }
        total = sum(weights.get(k, 0.0) * v for k, v in components.items())

        reasons: list[str] = []
        if required and matched:
            reasons.append(f"Matches {len(matched)}/{len(required)} required skills")
        if history_score >= 0.5:
            reasons.append("Track record on similar jobs")
        if category_score == 1.0 and job.category:
            reasons.append(f"Experienced in {category.title()}")
        if stats.avg_rating is not None:
            reasons.append(f"{stats.avg_rating:.1f}★ from {stats.n_reviews} review{'s' if stats.n_reviews != 1 else ''}")
        if text_score >= 0.6:
            reasons.append("Profile closely matches the description")

        return {
            "score": round(total * 100),
            "components": {k: round(v * 100) for k, v in components.items()},
            "matched_skills": [self.display(s) for s in matched],
            "missing_skills": [self.display(s) for s in missing],
            "reasons": reasons,
        }

    # ── Recommendations ───────────────────────────────────────────────────

    def recommend_jobs(self, user_id: int, limit: int = 10) -> dict:
        snap = self.snap
        applied = {p.job_id for p in snap.proposals_by_freelancer.get(user_id, [])}
        results = []
        for job in self.jobs:
            if job.buyer_id == user_id or job.id in applied or job.id in snap.filled_job_ids:
                continue
            match = self.score(user_id, job.id)
            if match["score"] >= MIN_RECOMMEND_SCORE:
                results.append({"job_id": job.id, **match})
        results.sort(key=lambda r: r["score"], reverse=True)
        top = results[:limit]
        return {"recommendations": top, "suggested_searches": self._suggested_searches(user_id, results[:10])}

    def display(self, skill: str) -> str:
        return self._display.get(skill, skill.title())

    def recommend_freelancers(self, job_id: int, limit: int = 10, exclude: set[int] | None = None) -> list[dict]:
        snap = self.snap
        job = snap.jobs[job_id]
        applied = {p.freelancer_id for p in snap.proposals_by_job.get(job_id, [])}
        results = []
        for user in self.freelancers:
            if user.id == job.buyer_id or (exclude and user.id in exclude):
                continue
            match = self.score(user.id, job_id)
            if match["score"] >= MIN_RECOMMEND_SCORE:
                results.append({"freelancer_id": user.id, "has_applied": user.id in applied, **match})
        results.sort(key=lambda r: r["score"], reverse=True)
        return results[:limit]

    def _suggested_searches(self, user_id: int, results: list[dict]) -> list[str]:
        """Search terms worth trying: skills the freelancer has that recommended jobs ask for, then categories."""
        weights: Counter[str] = Counter()
        for r in results:
            for skill in r["matched_skills"]:
                weights[skill] += r["score"]
            job = self.snap.jobs[r["job_id"]]
            if job.category:
                weights[normalize_category(job.category).title()] += r["score"] * 0.5
        for skill in parse_skills(self.snap.users[user_id].skills)[:3]:
            weights[self.display(skill)] += 1
        return [term for term, _ in weights.most_common(6)]
