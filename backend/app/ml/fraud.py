"""
Freelancer scam & fake-profile detection.

Three signals are blended into one risk score per account:
  - Supervised classifier (XGBoost; sklearn GradientBoosting if xgboost is
    unavailable) trained on synthetic scam archetypes plus every account an
    admin has labelled "fraud" or "legit" (labels carry a large weight, so the
    model adapts to this platform as admins review accounts)
  - Isolation Forest anomaly score against a population of normal behaviour
  - Transparent rules, which also produce the human-readable reasons
"""

import math
from datetime import timedelta

import numpy as np
from sklearn.ensemble import IsolationForest
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.preprocessing import StandardScaler

from app.ml.snapshot import Snapshot
from app.ml.text import count_contact_leaks, find_scam_phrases, normalize_category, parse_skills, tokenize

try:
    from xgboost import XGBClassifier

    def _make_classifier():
        return XGBClassifier(
            n_estimators=200, max_depth=3, learning_rate=0.08, subsample=0.9,
            colsample_bytree=0.9, eval_metric="logloss", random_state=42, n_jobs=1,
        ), "XGBoost"
except ImportError:  # pragma: no cover - depends on the environment
    from sklearn.ensemble import GradientBoostingClassifier

    def _make_classifier():
        return GradientBoostingClassifier(n_estimators=200, max_depth=3, learning_rate=0.08, random_state=42), "GradientBoosting"


FEATURES = [
    "account_age_days", "profile_completeness", "is_verified", "bio_words", "n_gigs", "min_gig_price_ratio",
    "n_proposals", "proposals_per_day", "max_proposals_24h", "cover_letter_similarity",
    "messages_per_day", "message_similarity", "contact_leak_hits", "scam_phrase_hits",
    "n_reviews", "max_reviews_24h", "repeat_reviewer_ratio", "avg_rating", "max_reviews_given_24h",
]
_LOG_FEATURES = {
    "account_age_days", "bio_words", "n_gigs", "n_proposals", "proposals_per_day", "max_proposals_24h",
    "messages_per_day", "contact_leak_hits", "scam_phrase_hits", "n_reviews", "max_reviews_24h",
    "max_reviews_given_24h",
}
NEUTRAL_RATING = 4.0
LABEL_WEIGHT = 25.0          # one admin verdict outweighs many synthetic rows
BLEND = {"supervised": 0.6, "anomaly": 0.25, "rules": 0.15}
HIGH_RISK, MEDIUM_RISK = 0.65, 0.35


def _vectorize(rows: list[dict]) -> np.ndarray:
    return np.array([
        [math.log1p(max(r[f], 0.0)) if f in _LOG_FEATURES else float(r[f]) for f in FEATURES]
        for r in rows
    ])


def _max_in_window(timestamps: list, hours: int = 24) -> int:
    times = sorted(timestamps)
    best, start = 0, 0
    for end in range(len(times)):
        while times[end] - times[start] > timedelta(hours=hours):
            start += 1
        best = max(best, end - start + 1)
    return best


def _sigmoid(x: float) -> float:
    return 1 / (1 + math.exp(-x))


# ── Synthetic training data ───────────────────────────────────────────────────

def _legit_rows(rng: np.random.Generator, n: int) -> list[dict]:
    rows = []
    for _ in range(n):
        freelancer = rng.random() < 0.6
        age = math.exp(rng.uniform(math.log(3), math.log(1000)))
        n_props = int(min(rng.poisson(1 + age / 20), 80)) if freelancer else 0
        n_msgs = int(min(rng.poisson(age * 0.3), 400))
        n_reviews = int(rng.poisson(min(age / 30, 10))) if freelancer else 0
        n_gigs = int(rng.poisson(2)) if freelancer else 0
        rows.append({
            "account_age_days": age,
            "profile_completeness": float(rng.beta(5, 2)),
            "is_verified": float(rng.random() < 0.92),
            "bio_words": 0 if rng.random() < 0.15 else float(round(rng.lognormal(math.log(35), 0.6))),
            "n_gigs": n_gigs,
            "min_gig_price_ratio": float(rng.lognormal(0, 0.35)) if n_gigs else 1.0,
            "n_proposals": n_props,
            "proposals_per_day": n_props / max(age, 1),
            "max_proposals_24h": min(n_props, 1 + int(rng.poisson(0.7))),
            "cover_letter_similarity": float(rng.beta(2, 7)) if n_props >= 2 else 0.0,
            "messages_per_day": n_msgs / max(age, 1),
            "message_similarity": float(rng.beta(2, 6)) if n_msgs >= 2 else 0.0,
            "contact_leak_hits": int(rng.poisson(0.15)),
            "scam_phrase_hits": int(rng.poisson(0.05)),
            "n_reviews": n_reviews,
            "max_reviews_24h": min(n_reviews, 1 + int(rng.poisson(0.3))) if n_reviews else 0,
            "repeat_reviewer_ratio": float(rng.beta(1.5, 5)) if n_reviews >= 2 else 0.0,
            "avg_rating": float(np.clip(rng.normal(4.4, 0.45), 1, 5)) if n_reviews else NEUTRAL_RATING,
            "max_reviews_given_24h": int(rng.poisson(0.3)) if not freelancer else 0,
        })
    return rows


def _scam_rows(rng: np.random.Generator, n: int) -> list[dict]:
    base = _legit_rows(rng, n)
    rows = []
    for row in base:
        kind = rng.choice(["spam_profile", "review_farm", "underpricing", "fake_buyer"])
        age = math.exp(rng.uniform(math.log(0.2), math.log(30)))
        row["account_age_days"] = age

        if kind == "spam_profile":
            n_props = int(rng.integers(8, 60))
            row.update({
                "profile_completeness": float(rng.beta(2, 5)),
                "is_verified": float(rng.random() < 0.35),
                "bio_words": int(rng.poisson(6)),
                "n_proposals": n_props,
                "proposals_per_day": n_props / max(age, 1),
                "max_proposals_24h": max(5, int(n_props * rng.uniform(0.3, 1))),
                "cover_letter_similarity": float(rng.beta(8, 2)),
                "contact_leak_hits": int(rng.poisson(1.5)),
                "scam_phrase_hits": int(rng.poisson(1.2)),
                "messages_per_day": float(rng.uniform(3, 40)),
                "message_similarity": float(rng.beta(6, 2)),
            })
        elif kind == "review_farm":
            n_reviews = int(rng.integers(5, 30))
            row.update({
                "profile_completeness": float(rng.beta(3, 3)),
                "n_reviews": n_reviews,
                "max_reviews_24h": max(4, int(n_reviews * rng.uniform(0.4, 1))),
                "repeat_reviewer_ratio": float(rng.beta(6, 2)),
                "avg_rating": float(rng.uniform(4.85, 5.0)),
            })
        elif kind == "underpricing":
            n_gigs = int(rng.integers(1, 5))
            row.update({
                "n_gigs": n_gigs,
                "min_gig_price_ratio": float(rng.uniform(0.03, 0.3)),
                "contact_leak_hits": int(rng.poisson(2)) + 1,
                "scam_phrase_hits": int(rng.poisson(1.5)),
            })
        else:  # fake_buyer luring freelancers off-platform / shill reviewer
            row.update({
                "n_gigs": 0, "min_gig_price_ratio": 1.0, "n_proposals": 0, "proposals_per_day": 0.0,
                "max_proposals_24h": 0, "cover_letter_similarity": 0.0, "n_reviews": 0,
                "max_reviews_24h": 0, "repeat_reviewer_ratio": 0.0, "avg_rating": NEUTRAL_RATING,
                "messages_per_day": float(rng.uniform(4, 50)),
                "message_similarity": float(rng.beta(7, 2)),
                "contact_leak_hits": int(rng.poisson(2)) + 1,
                "scam_phrase_hits": int(rng.poisson(1.5)) + int(rng.random() < 0.5),
                "max_reviews_given_24h": int(rng.integers(4, 15)) if rng.random() < 0.5 else int(rng.poisson(0.3)),
            })

        # Harder examples: some scammers look normal on part of the signals
        if rng.random() < 0.3:
            legit = _legit_rows(rng, 1)[0]
            for key in rng.choice(FEATURES, size=2, replace=False):
                row[key] = legit[key]
        rows.append(row)
    return rows


# ── Detector ──────────────────────────────────────────────────────────────────

class FraudDetector:
    def __init__(self, snap: Snapshot, seed: int = 42) -> None:
        self.snap = snap
        rng = np.random.default_rng(seed)
        self.users = [u for u in snap.users.values() if u.role != "admin"]

        self._text_vectorizer = self._fit_text_vectorizer()
        self._category_medians = self._gig_price_medians()
        self.features: dict[int, dict] = {}
        self.evidence: dict[int, dict] = {}
        for u in self.users:
            self.features[u.id], self.evidence[u.id] = self._extract(u)

        legit, scam = _legit_rows(rng, 600), _scam_rows(rng, 260)
        real_rows = [self.features[u.id] for u in self.users]
        labelled = [u for u in self.users if u.fraud_label in ("fraud", "legit")]

        # Supervised model: synthetic archetypes + admin verdicts
        X = _vectorize(legit + scam + [self.features[u.id] for u in labelled])
        y = np.array([0] * len(legit) + [1] * len(scam) + [int(u.fraud_label == "fraud") for u in labelled])
        flip = rng.random(len(legit) + len(scam)) < 0.02  # label noise keeps probabilities soft
        y[: len(flip)] = np.where(flip, 1 - y[: len(flip)], y[: len(flip)])
        weights = np.array([1.0] * (len(legit) + len(scam)) + [LABEL_WEIGHT] * len(labelled))
        self.classifier, self.classifier_name = _make_classifier()
        self.classifier.fit(X, y, sample_weight=weights)
        self.n_labelled = len(labelled)
        self.n_synthetic = len(legit) + len(scam)

        # Unsupervised model: what does normal behaviour look like?
        normal = legit + [self.features[u.id] for u in labelled if u.fraud_label == "legit"]
        self.scaler = StandardScaler().fit(_vectorize(normal + real_rows))
        self.isolation = IsolationForest(n_estimators=200, contamination="auto", random_state=seed)
        self.isolation.fit(self.scaler.transform(_vectorize(normal)))

        self.reports: dict[int, dict] = {}
        if real_rows:
            X_real = _vectorize(real_rows)
            supervised = self.classifier.predict_proba(X_real)[:, 1]
            anomaly = self.isolation.decision_function(self.scaler.transform(X_real))
            for u, sup, dec in zip(self.users, supervised, anomaly):
                self.reports[u.id] = self._report(u, float(sup), float(dec))

    # ── Feature extraction ────────────────────────────────────────────────

    def _fit_text_vectorizer(self) -> TfidfVectorizer | None:
        corpus = [p.cover_letter for p in self.snap.proposals] + [m.content for m in self.snap.messages]
        if not any(tokenize(t) for t in corpus):
            return None
        return TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True).fit(corpus)

    def _mean_pairwise_similarity(self, texts: list[str]) -> float:
        texts = [t for t in texts if t and t.strip()]
        if len(texts) < 2 or self._text_vectorizer is None:
            return 0.0
        m = self._text_vectorizer.transform(texts)
        sims = (m @ m.T).toarray()
        n = len(texts)
        return float((sims.sum() - np.trace(sims)) / (n * (n - 1)))

    def _gig_price_medians(self) -> dict[str, float]:
        by_cat: dict[str, list[float]] = {}
        for g in self.snap.gigs:
            if g.price and g.price > 0:
                by_cat.setdefault(normalize_category(g.category), []).append(g.price)
        return {cat: float(np.median(prices)) for cat, prices in by_cat.items() if len(prices) >= 2}

    def _extract(self, user) -> tuple[dict, dict]:
        snap = self.snap
        age = max((snap.now - user.created_at).total_seconds() / 86400, 0.01)
        gigs = snap.gigs_by_user.get(user.id, [])
        proposals = snap.proposals_by_freelancer.get(user.id, [])
        messages = snap.messages_by_sender.get(user.id, [])
        reviews = snap.reviews_by_freelancer.get(user.id, [])
        given = snap.reviews_by_buyer.get(user.id, [])

        price_ratios = [
            g.price / self._category_medians[normalize_category(g.category)]
            for g in gigs if g.price and normalize_category(g.category) in self._category_medians
        ]

        texts = [user.bio, user.tagline] + [f"{g.title} {g.description or ''}" for g in gigs]
        texts += [p.cover_letter for p in proposals] + [m.content for m in messages]
        scam_phrases = sorted({phrase for t in texts for phrase in find_scam_phrases(t)})
        contact_hits = sum(count_contact_leaks(t) for t in texts)
        unique_reviewers = len({r.buyer_id for r in reviews})

        features = {
            "account_age_days": age,
            "profile_completeness": snap.profile_completeness(user.id),
            "is_verified": float(bool(user.is_verified)),
            "bio_words": len((user.bio or "").split()),
            "n_gigs": len(gigs),
            "min_gig_price_ratio": min(price_ratios) if price_ratios else 1.0,
            "n_proposals": len(proposals),
            "proposals_per_day": len(proposals) / max(age, 1),
            "max_proposals_24h": _max_in_window([p.created_at for p in proposals]),
            "cover_letter_similarity": self._mean_pairwise_similarity([p.cover_letter for p in proposals]),
            "messages_per_day": len(messages) / max(age, 1),
            "message_similarity": self._mean_pairwise_similarity([m.content for m in messages[-50:]]),
            "contact_leak_hits": contact_hits,
            "scam_phrase_hits": len(scam_phrases),
            "n_reviews": len(reviews),
            "max_reviews_24h": _max_in_window([r.created_at for r in reviews]),
            "repeat_reviewer_ratio": (1 - unique_reviewers / len(reviews)) if len(reviews) >= 2 else 0.0,
            "avg_rating": (sum(r.rating for r in reviews) / len(reviews)) if reviews else NEUTRAL_RATING,
            "max_reviews_given_24h": _max_in_window([r.created_at for r in given]),
        }
        evidence = {"scam_phrases": scam_phrases, "n_messages": len(messages), "skills": parse_skills(user.skills)}
        return features, evidence

    # ── Scoring & explanations ────────────────────────────────────────────

    def _flags(self, f: dict, ev: dict) -> list[dict]:
        flags: list[dict] = []

        def flag(code: str, message: str, severity: float) -> None:
            flags.append({"code": code, "message": message, "severity": severity})

        if f["max_proposals_24h"] >= 8:
            flag("proposal_burst", f"Sent {f['max_proposals_24h']} proposals within 24 hours", 0.35)
        if f["account_age_days"] < 3 and f["n_proposals"] >= 5:
            flag("new_account_spam", "Brand-new account sending many proposals", 0.3)
        if f["cover_letter_similarity"] >= 0.6 and f["n_proposals"] >= 3:
            flag("duplicate_proposals", f"Cover letters are {f['cover_letter_similarity']:.0%} identical (copy-paste)", 0.3)
        if f["contact_leak_hits"] >= 1:
            flag("off_platform_contact", f"Shares off-platform contact details ({f['contact_leak_hits']} mention{'s' if f['contact_leak_hits'] != 1 else ''})", 0.3)
        if ev["scam_phrases"]:
            shown = ", ".join(f'"{p}"' for p in ev["scam_phrases"][:3])
            flag("scam_phrases", f"Uses known scam phrases: {shown}", 0.4)
        if f["max_reviews_24h"] >= 4:
            flag("review_velocity", f"Received {f['max_reviews_24h']} reviews within 24 hours", 0.35)
        if f["repeat_reviewer_ratio"] >= 0.5 and f["n_reviews"] >= 3:
            flag("repeat_reviewers", "Most reviews come from the same buyer(s)", 0.3)
        if f["max_reviews_given_24h"] >= 4:
            flag("review_ring", f"Gave {f['max_reviews_given_24h']} reviews within 24 hours (possible review ring)", 0.35)
        if f["min_gig_price_ratio"] < 0.35:
            flag("underpriced_gig", f"Gig priced {1 - f['min_gig_price_ratio']:.0%} below the category median", 0.25)
        if f["message_similarity"] >= 0.8 and ev["n_messages"] >= 3:
            flag("mass_messaging", "Sends near-identical messages to many users", 0.3)
        if f["messages_per_day"] >= 15:
            flag("message_velocity", f"Very high messaging rate ({f['messages_per_day']:.0f}/day)", 0.2)
        if not f["is_verified"]:
            flag("unverified", "Email address not verified", 0.1)
        if f["profile_completeness"] < 0.4:
            flag("sparse_profile", "Sparse profile (missing bio, skills or photo)", 0.1)
        return sorted(flags, key=lambda x: x["severity"], reverse=True)

    def _report(self, user, supervised: float, decision: float) -> dict:
        f, ev = self.features[user.id], self.evidence[user.id]
        flags = self._flags(f, ev)
        # decision_function < 0 means "anomalous"; map to 0–1 with a soft threshold
        anomaly = _sigmoid(-decision * 12)
        rules = min(1.0, sum(fl["severity"] for fl in flags))
        risk = BLEND["supervised"] * supervised + BLEND["anomaly"] * anomaly + BLEND["rules"] * rules
        level = "high" if risk >= HIGH_RISK else "medium" if risk >= MEDIUM_RISK else "low"
        return {
            "user_id": user.id,
            "name": user.name,
            "email": user.email,
            "role": user.role,
            "created_at": user.created_at,
            "risk_score": round(risk * 100),
            "risk_level": level,
            "supervised_score": round(supervised * 100),
            "anomaly_score": round(anomaly * 100),
            "rule_score": round(rules * 100),
            "flags": flags,
            "label": user.fraud_label,
            "signals": {
                "account_age_days": round(f["account_age_days"], 1),
                "proposals": f["n_proposals"],
                "max_proposals_24h": f["max_proposals_24h"],
                "cover_letter_similarity": round(f["cover_letter_similarity"], 2),
                "reviews": f["n_reviews"],
                "max_reviews_24h": f["max_reviews_24h"],
                "contact_leaks": f["contact_leak_hits"],
                "scam_phrases": ev["scam_phrases"],
            },
        }

    def risk(self, user_id: int) -> float:
        """Risk 0–1 for one account (confirmed fraud → 1, confirmed legit → 0)."""
        user = self.snap.users.get(user_id)
        if user is not None and user.fraud_label == "fraud":
            return 1.0
        if user is not None and user.fraud_label == "legit":
            return 0.0
        report = self.reports.get(user_id)
        return report["risk_score"] / 100 if report else 0.0

    def all_reports(self) -> list[dict]:
        return sorted(self.reports.values(), key=lambda r: r["risk_score"], reverse=True)

    @property
    def model_info(self) -> dict:
        return {
            "supervised_model": self.classifier_name,
            "anomaly_model": "IsolationForest",
            "labelled_accounts": self.n_labelled,
            "synthetic_samples": self.n_synthetic,
        }
