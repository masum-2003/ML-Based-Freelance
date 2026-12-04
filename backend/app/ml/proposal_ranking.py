"""
Smart proposal ranking & success-probability predictor.

For every proposal we build a feature vector (skill match, relevance of the
cover letter, the freelancer's past ratings and hire rate, budget fit, delivery
time, profile quality and fraud risk) and a logistic-regression model turns it
into P(proposal gets accepted), shown to buyers as "92% Match".

Training data:
  - real outcomes: accepted proposals = 1; rejected proposals, and pending ones
    on jobs that already hired someone else = 0. Track-record features are
    computed only from history *before* each proposal, so labels don't leak.
  - synthetic prior samples drawn from an expert-weighted model, whose weight
    fades as real outcomes accumulate (cold-start strategy).
"""

import math
import statistics
from datetime import date, datetime, timedelta

import numpy as np
from sklearn.linear_model import LogisticRegression

from app.ml.fraud import HIGH_RISK, FraudDetector
from app.ml.matching import MatchingEngine
from app.ml.snapshot import Snapshot
from app.ml.text import parse_skills, soft_skill_overlap, tokenize

FEATURES = [
    "skill_match", "text_relevance", "proven_rating", "acceptance_rate", "experience",
    "budget_fit", "delivery_fit", "cover_letter_quality", "profile_completeness", "fraud_risk",
]
FACTOR_LABELS = {
    "skill_match": "Skill match",
    "text_relevance": "Relevance",
    "proven_rating": "Past ratings",
    "acceptance_rate": "Hire rate",
    "experience": "Experience",
    "budget_fit": "Budget fit",
    "delivery_fit": "Delivery time",
    "cover_letter_quality": "Cover letter",
    "profile_completeness": "Profile",
    "fraud_risk": "Trust",
}

# Expert prior used to generate cold-start samples (log-odds of being hired)
PRIOR_BIAS = -4.2
PRIOR_WEIGHTS = {
    "skill_match": 2.6, "text_relevance": 1.4, "proven_rating": 1.6, "acceptance_rate": 0.9,
    "experience": 0.8, "budget_fit": 1.6, "delivery_fit": 0.7, "cover_letter_quality": 0.9,
    "profile_completeness": 0.6, "fraud_risk": -3.5,
}
SYNTHETIC_SAMPLES = 1500
REAL_SAMPLE_WEIGHT = 4.0
TOP_PICK_MIN_PROBABILITY = 0.6


def _parse_deadline(raw: str | None) -> date | None:
    if not raw:
        return None
    try:
        return datetime.strptime(raw.strip()[:10], "%Y-%m-%d").date()
    except ValueError:
        return None


class ProposalRanker:
    def __init__(self, snap: Snapshot, matcher: MatchingEngine, fraud: FraudDetector, seed: int = 42) -> None:
        self.snap = snap
        self.matcher = matcher
        self.fraud = fraud
        rng = np.random.default_rng(seed)

        real_X, real_y = [], []
        for p in snap.proposals:
            label = self._outcome(p)
            if label is not None and p.job_id in snap.jobs:
                feats, _ = self.features(p, historical=True)
                real_X.append([feats[f] for f in FEATURES])
                real_y.append(label)
        self.n_real = len(real_X)

        syn_X = self._synthetic_features(rng, SYNTHETIC_SAMPLES)
        logits = PRIOR_BIAS + syn_X @ np.array([PRIOR_WEIGHTS[f] for f in FEATURES])
        syn_y = (rng.random(SYNTHETIC_SAMPLES) < 1 / (1 + np.exp(-logits))).astype(int)
        synthetic_weight = max(0.2, 1 - self.n_real / 250)

        X = np.vstack([syn_X] + ([np.array(real_X)] if real_X else []))
        y = np.concatenate([syn_y, np.array(real_y, dtype=int)])
        w = np.concatenate([np.full(SYNTHETIC_SAMPLES, synthetic_weight), np.full(self.n_real, REAL_SAMPLE_WEIGHT)])

        self.model = LogisticRegression(C=2.0, max_iter=2000)
        self.model.fit(X, y, sample_weight=w)
        self.feature_means = np.average(X, axis=0, weights=w)

    # ── Training helpers ──────────────────────────────────────────────────

    def _outcome(self, proposal) -> int | None:
        if proposal.status == "accepted":
            return 1
        if proposal.status == "rejected":
            return 0
        if proposal.job_id in self.snap.filled_job_ids:
            return 0  # buyer hired someone else
        return None

    @staticmethod
    def _synthetic_features(rng: np.random.Generator, n: int) -> np.ndarray:
        rating = rng.beta(6, 2, n)
        confidence = rng.random(n)
        columns = {
            "skill_match": rng.beta(2, 2, n),
            "text_relevance": rng.beta(2, 3, n),
            "proven_rating": rating * confidence,
            "acceptance_rate": rng.beta(2, 4, n),
            "experience": rng.beta(1.5, 3, n),
            "budget_fit": rng.beta(3, 1.5, n),
            "delivery_fit": rng.beta(4, 1.5, n),
            "cover_letter_quality": rng.beta(3, 2, n),
            "profile_completeness": rng.beta(4, 2, n),
            "fraud_risk": rng.beta(1, 12, n),
        }
        return np.column_stack([columns[f] for f in FEATURES])

    # ── Features ──────────────────────────────────────────────────────────

    def features(self, proposal, historical: bool = False) -> tuple[dict, dict]:
        """Return (model features 0–1, raw details used for explanations)."""
        snap = self.snap
        job = snap.jobs[proposal.job_id]
        user = snap.users.get(proposal.freelancer_id)
        stats = snap.freelancer_stats(
            proposal.freelancer_id,
            before=proposal.created_at if historical else None,
            exclude_proposal_id=proposal.id,
        )

        required = parse_skills(job.skills)
        profile_tokens = self.matcher.profile_tokens(proposal.freelancer_id) | tokenize(proposal.cover_letter)
        skill_match, matched, _ = soft_skill_overlap(
            required, parse_skills(user.skills if user else None), profile_tokens
        )

        profile_text = self.matcher.freelancer_document(proposal.freelancer_id)
        relevance = self.matcher.text_similarity(f"{proposal.cover_letter} {profile_text}", job.id)
        text_relevance = 1 - math.exp(-relevance / 0.15)
        if not required:
            skill_match = text_relevance

        review_confidence = 1 - math.exp(-stats.n_reviews / 3)
        experience = 1 - math.exp(-stats.n_accepted / 3)

        # Budget fit: against the job's budget range if given, else against the other bids
        siblings = snap.proposals_by_job.get(job.id, [])
        bid, budget_note = proposal.bid_amount, "neutral"
        lo, hi = job.budget_min, job.budget_max
        if lo or hi:
            lo = lo or 0.0
            hi = hi or float("inf")
            if lo <= bid <= hi:
                budget_fit, budget_note = 1.0, "within"
            elif bid < lo:
                budget_fit, budget_note = 0.75 * bid / lo, "below"
            else:
                budget_fit, budget_note = max(0.0, 1 - 2 * (bid - hi) / hi), "above"
        elif len(siblings) >= 2:
            median_bid = statistics.median(p.bid_amount for p in siblings) or bid
            budget_fit = math.exp(-abs(math.log(max(bid, 1) / max(median_bid, 1))) * 1.5)
            budget_note = "near_median" if budget_fit >= 0.8 else "far_from_median"
        else:
            budget_fit = 0.7

        median_days = statistics.median(p.delivery_days for p in siblings) if siblings else proposal.delivery_days
        delivery_fit = math.exp(-max(0.0, proposal.delivery_days / max(median_days, 1) - 1) * 1.2)
        # Only meaningful while the deadline was still ahead when the proposal was sent
        deadline = _parse_deadline(job.deadline)
        misses_deadline = bool(
            deadline
            and deadline >= proposal.created_at.date()
            and (proposal.created_at + timedelta(days=proposal.delivery_days)).date() > deadline
        )
        if misses_deadline:
            delivery_fit *= 0.5

        words = len(proposal.cover_letter.split())
        job_tokens = tokenize(f"{job.title} {job.skills or ''}")
        coverage = len(job_tokens & tokenize(proposal.cover_letter)) / len(job_tokens) if job_tokens else 0.5
        cover_quality = 0.5 * min(1.0, words / 60) + 0.5 * min(1.0, coverage * 1.5)

        feats = {
            "skill_match": skill_match,
            "text_relevance": text_relevance,
            "proven_rating": stats.rating_score * review_confidence,
            "acceptance_rate": stats.acceptance_rate,
            "experience": experience,
            "budget_fit": budget_fit,
            "delivery_fit": delivery_fit,
            "cover_letter_quality": cover_quality,
            "profile_completeness": snap.profile_completeness(proposal.freelancer_id),
            "fraud_risk": self.fraud.risk(proposal.freelancer_id),
        }
        details = {
            "required": required, "matched": matched, "stats": stats, "budget_note": budget_note,
            "median_days": median_days, "misses_deadline": misses_deadline, "words": words,
        }
        return feats, details

    # ── Prediction ────────────────────────────────────────────────────────

    def predict(self, proposal) -> dict:
        feats, details = self.features(proposal)
        x = np.array([[feats[f] for f in FEATURES]])
        probability = float(self.model.predict_proba(x)[0, 1])
        contributions = self.model.coef_[0] * (x[0] - self.feature_means)

        factors = [
            {
                "key": f,
                "label": FACTOR_LABELS[f],
                "value": round((1 - feats[f] if f == "fraud_risk" else feats[f]) * 100),
                "impact": round(float(c), 3),
            }
            for f, c in zip(FEATURES, contributions)
        ]
        highlights, concerns = self._explain(proposal, feats, details, dict(zip(FEATURES, contributions)))
        return {
            "proposal_id": proposal.id,
            "success_probability": round(probability, 4),
            "match_percent": round(probability * 100),
            "factors": factors,
            "highlights": highlights,
            "concerns": concerns,
        }

    def rank_job(self, job_id: int) -> list[dict]:
        predictions = [self.predict(p) for p in self.snap.proposals_by_job.get(job_id, [])]
        predictions.sort(key=lambda r: r["success_probability"], reverse=True)
        for i, pred in enumerate(predictions, start=1):
            pred["rank"] = i
            pred["is_top_pick"] = i == 1 and pred["success_probability"] >= TOP_PICK_MIN_PROBABILITY
        return predictions

    def _explain(self, proposal, feats: dict, d: dict, impact: dict) -> tuple[list[str], list[str]]:
        stats = d["stats"]
        good: list[tuple[float, str]] = []
        bad: list[tuple[float, str]] = []

        def note(key: str, positive: str | None, negative: str | None) -> None:
            if impact[key] > 0.05 and positive:
                good.append((impact[key], positive))
            elif impact[key] < -0.05 and negative:
                bad.append((-impact[key], negative))

        n_req = len(d["required"])
        note("skill_match",
             f"Covers {len(d['matched'])}/{n_req} required skills" if n_req else "Strong skill fit",
             f"Covers only {len(d['matched'])}/{n_req} required skills" if n_req else "Weak skill fit")
        note("text_relevance", "Proposal and profile closely match the job", "Proposal is not very specific to this job")
        if stats.avg_rating is not None:
            note("proven_rating", f"{stats.avg_rating:.1f}★ average from {stats.n_reviews} review{'s' if stats.n_reviews != 1 else ''}",
                 f"Below-average ratings ({stats.avg_rating:.1f}★)")
        else:
            note("proven_rating", None, "No reviews yet")
        note("experience", f"Hired for {stats.n_accepted} job{'s' if stats.n_accepted != 1 else ''} on CreativeHut", "No completed jobs on CreativeHut yet")
        note("acceptance_rate", "High hire rate on past proposals", "Low hire rate on past proposals")
        budget_text = {
            "within": (f"Bid ৳{proposal.bid_amount:,.0f} is within your budget", None),
            "below": (None, "Bid is far below your budget — check scope"),
            "above": (None, f"Bid ৳{proposal.bid_amount:,.0f} is above your budget"),
            "near_median": ("Bid is in line with other proposals", None),
            "far_from_median": (None, "Bid differs a lot from other proposals"),
        }.get(d["budget_note"], (None, None))
        note("budget_fit", *budget_text)
        if d["misses_deadline"]:
            bad.append((1.0, f"{proposal.delivery_days}-day delivery misses your deadline"))
        else:
            days = f"{proposal.delivery_days} day{'s' if proposal.delivery_days != 1 else ''}"
            note("delivery_fit", f"Delivers in {days}", f"Slower than other bids ({days})")
        note("cover_letter_quality", "Detailed, tailored cover letter", "Short or generic cover letter")
        if feats["fraud_risk"] >= HIGH_RISK:
            bad.append((2.0, "Account flagged by fraud detection"))

        good.sort(reverse=True)
        bad.sort(reverse=True)
        return [t for _, t in good[:3]], [t for _, t in bad[:3]]

    @property
    def model_info(self) -> dict:
        return {"model": "LogisticRegression", "real_outcomes": self.n_real, "synthetic_samples": SYNTHETIC_SAMPLES}
