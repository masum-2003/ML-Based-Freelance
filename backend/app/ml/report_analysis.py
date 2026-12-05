"""
ML support for the user-report (fraud complaint) review queue.

When a user reports another user, three models help the admin decide which
reports to investigate first. The admin always makes the final decision.

1. Report classification (NLP)
   TF-IDF (word + character n-grams) + Logistic Regression reads the report's
   description and predicts its type: payment scam, fake account, fake job or
   harassment. Trained on a synthetic corpus plus every report an admin has
   resolved with a final category.

2. Suspicious activity detection (anomaly detection)
   An Isolation Forest learns what normal account activity looks like
   (reports received and filed, job posting and proposal rates, messaging,
   look-alike accounts) and scores how unusual each reported account is.

3. Fraud risk prediction (supervised)
   XGBoost (GradientBoosting fallback) predicts how likely the reported user
   really is a fraud. Labels come from admin-verified outcomes: a report the
   admin resolved with "warn" or "suspend" is a confirmed case, "dismiss" is
   not. The number of complaints alone is never used as a label; the synthetic
   bootstrap data deliberately includes users who were mass-reported but
   innocent, and real frauds with a single report.

The three scores and a set of transparent rules (which also produce the
human-readable "detected signals") are blended into a 0-100 risk score.
"""

import math
import re
from collections import Counter, defaultdict
from datetime import datetime, timedelta

import numpy as np
from sklearn.ensemble import IsolationForest
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import FeatureUnion, make_pipeline
from sklearn.preprocessing import StandardScaler

from app.ml.fraud import FraudDetector, _make_classifier, _max_in_window
from app.ml.snapshot import Snapshot, as_utc
from app.ml.text import find_scam_phrases

CATEGORIES = ["payment_scam", "fake_account", "fake_job", "harassment"]
CATEGORY_LABELS = {
    "payment_scam": "Payment Scam",
    "fake_account": "Fake Account",
    "fake_job": "Fake Job",
    "harassment": "Harassment",
    "other": "Other",
}
CONFIRMED_LABEL_WEIGHT = 20.0   # one admin-verified outcome outweighs many synthetic rows
CATEGORY_LABEL_WEIGHT = 5.0
BLEND = {"supervised": 0.55, "anomaly": 0.2, "rules": 0.25}
HIGH_RISK, MEDIUM_RISK = 0.65, 0.35

FEATURES = [
    "total_reports", "unique_reporters", "reports_last_7d", "max_reports_24h",
    "previous_confirmed_reports", "previous_dismissed_reports", "previous_violation",
    "account_age_days", "job_posting_frequency", "proposal_frequency",
    "completed_jobs", "transaction_count", "message_spam_score",
    "complaint_similarity", "payment_complaint_share", "reporter_credibility",
    "lookalike_accounts", "profile_risk",
]
ANOMALY_FEATURES = [
    "reports_last_7d", "max_reports_24h", "job_posting_frequency", "proposal_frequency",
    "messages_per_day", "reports_filed", "reports_filed_dismissed_share", "lookalike_accounts",
    "account_age_days",
]
_LOG_FEATURES = {
    "total_reports", "unique_reporters", "reports_last_7d", "max_reports_24h",
    "previous_confirmed_reports", "previous_dismissed_reports", "account_age_days",
    "job_posting_frequency", "proposal_frequency", "completed_jobs", "transaction_count",
    "lookalike_accounts", "messages_per_day", "reports_filed",
}


def _vectorize(rows: list[dict], names: list[str]) -> np.ndarray:
    return np.array([
        [math.log1p(max(float(r[f]), 0.0)) if f in _LOG_FEATURES else float(r[f]) for f in names]
        for r in rows
    ])


def _sigmoid(x: float) -> float:
    return 1 / (1 + math.exp(-x))


# ── 1. Synthetic corpus for the report classifier ────────────────────────────

_AMOUNTS = ["500", "2000", "5,000", "10k", "15000", "25,000"]
_CORPUS_TEMPLATES = {
    "payment_scam": [
        "He took advance payment of {amt} taka and then disappeared without delivering anything",
        "Asked me to pay {amt} outside the platform through bkash and never did the work",
        "I paid {amt} tk in advance, now he is not replying to my messages",
        "Freelancer demanded payment first via nagad then blocked me",
        "She asked for money outside CreativeHut to avoid fees and ran away with my {amt}",
        "Took my money and delivered nothing, payment scam",
        "Buyer received the full work but refuses to pay me the {amt} taka we agreed",
        "Client said he would pay after delivery but never released the payment",
        "Wants me to send a security deposit of {amt} before he releases my earnings",
        "Asked me to pay via crypto usdt instead of the wallet, very suspicious",
        "taka niye ar kaj dey nai, phone o dhore na",
        "advance {amt} taka niyeche kintu kono kaj kore nai",
        "He sent a fake payment screenshot and asked me to start the work",
        "Charged me twice and refused to refund the extra {amt} tk",
        "Promised a refund of {amt} but never sent it back, keeps making excuses about the payment",
    ],
    "fake_account": [
        "The profile photo is stolen from someone else on the internet",
        "This is the same person using multiple accounts with different names",
        "His portfolio is copied from Behance, none of the work is his own",
        "The account uses a fake name and fake reviews from friends",
        "Same person created another account after being blocked",
        "Profile claims ten years of experience but the account was created yesterday",
        "All of the five star reviews come from the same few accounts, fake reviews",
        "He pretends to be a company that does not exist, the NID and photo do not match",
        "Impersonating a well known designer and using their samples",
        "Ekjon manush onek gulo account khule rekheche",
        "The person in the video call was different from the profile picture",
        "Uses a fake identity and copied someone else's certificates",
        "This account is a duplicate of a suspended user with the same phone number",
        "Profile details are fake, the university and job history are made up",
        "Bot account sending the same message to everyone, not a real person",
    ],
    "fake_job": [
        "The job post asks for a registration fee of {amt} before you can start working",
        "This job is fake, they want us to pay for training first",
        "Buyer posted the job only to collect free samples and never hires anyone",
        "It is an MLM scheme disguised as a data entry job",
        "They asked for a security deposit of {amt} tk to get the job",
        "The job description promises 50k per month for simple copy paste work, clearly fake",
        "Job requires buying their software package before starting",
        "Posted a fake project and asked freelancers to complete a long unpaid test task",
        "Registration fee chay, kaj er kono kotha nai",
        "The project does not exist, the company website is fake",
        "He posts the same job every week and takes free work from the test task",
        "They asked me to invest money to join the team, earn from home scheme",
        "Fake job offer asking for my bank details and password",
        "The job is a recruitment scam, they want joining fee via bkash",
        "Posting jobs to promote a betting app, not real work",
    ],
    "harassment": [
        "He uses abusive language and insults me in the chat",
        "The client threatened me when I asked for a revision",
        "Keeps sending me messages late at night even after I asked him to stop",
        "She is sending inappropriate and offensive messages",
        "He threatened to leave fake bad reviews unless I work for free",
        "Kharap bhasha use kore, gali dey",
        "Rude and disrespectful behaviour, shouting at me in voice messages",
        "Sent personal and sexual comments about my profile picture",
        "Threatening to share my personal information online",
        "Bullying me and calling me names because of my religion",
        "Keeps calling my personal phone number repeatedly and harassing me",
        "Uses hate speech in messages and comments",
        "Bar bar message diye birokto kore, threat dey",
        "He insulted my family and used very bad words",
        "Stalking my social media accounts and messaging my friends",
    ],
}
_PREFIXES = ["", "Please help. ", "I want to report this user. ", "Urgent: ", "Hello admin, ", "This user is a problem. "]
_SUFFIXES = ["", " Please take action.", " I have screenshots.", " Others have had the same problem.", " Please check his account."]


def _synthetic_corpus(rng: np.random.Generator) -> tuple[list[str], list[str]]:
    texts, labels = [], []
    for label, templates in _CORPUS_TEMPLATES.items():
        for template in templates:
            for _ in range(8):
                text = rng.choice(_PREFIXES) + template.format(amt=rng.choice(_AMOUNTS)) + rng.choice(_SUFFIXES)
                texts.append(text)
                labels.append(label)
    return texts, labels


class ReportClassifier:
    """TF-IDF (word + char n-grams) + Logistic Regression over report descriptions."""

    MIN_CONFIDENCE = 0.4  # below this the predicted type is shown as "other"

    def __init__(self, reports: list, rng: np.random.Generator) -> None:
        texts, labels = _synthetic_corpus(rng)
        weights = [1.0] * len(texts)
        self.n_synthetic = len(texts)
        admin_labelled = [r for r in reports if r.final_category in CATEGORIES]
        for r in admin_labelled:
            texts.append(r.description)
            labels.append(r.final_category)
            weights.append(CATEGORY_LABEL_WEIGHT)
        self.n_labelled = len(admin_labelled)

        features = FeatureUnion([
            ("words", TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True, min_df=1)),
            ("chars", TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), sublinear_tf=True, min_df=2)),
        ])
        self.pipeline = make_pipeline(features, LogisticRegression(max_iter=2000, C=4.0, class_weight="balanced"))
        self.pipeline.fit(texts, labels, logisticregression__sample_weight=np.array(weights))
        self.classes = list(self.pipeline.classes_)

    def predict(self, text: str) -> dict:
        probs = self.pipeline.predict_proba([text or ""])[0]
        ranked = sorted(zip(self.classes, probs), key=lambda x: x[1], reverse=True)
        best, confidence = ranked[0]
        return {
            "predicted": best if confidence >= self.MIN_CONFIDENCE else "other",
            "confidence": round(float(confidence) * 100),
            "probabilities": {c: round(float(p) * 100) for c, p in ranked},
        }


# ── 3. Synthetic bootstrap rows for the risk model ───────────────────────────

def _legit_rows(rng: np.random.Generator, n: int) -> list[dict]:
    rows = []
    for i in range(n):
        brigaded = i % 5 == 0  # mass-reported (e.g. by a competitor's friends) but innocent
        total = int(rng.integers(4, 14)) if brigaded else int(rng.choice([1, 1, 1, 2, 2, 3]))
        age = math.exp(rng.uniform(math.log(20), math.log(1200)))
        rows.append({
            "total_reports": total,
            "unique_reporters": max(1, total - int(rng.integers(0, 2))),
            "reports_last_7d": total if brigaded else int(rng.integers(0, total + 1)),
            "max_reports_24h": int(rng.integers(3, total + 1)) if brigaded else 1,
            "previous_confirmed_reports": 0 if rng.random() < 0.95 else 1,
            "previous_dismissed_reports": int(rng.poisson(1.5 if brigaded else 0.4)),
            "previous_violation": float(rng.random() < 0.05),
            "account_age_days": age,
            "job_posting_frequency": float(rng.gamma(1.5, 1.2)),
            "proposal_frequency": float(rng.gamma(1.5, 2.0)),
            "completed_jobs": int(rng.poisson(min(age / 25, 25))),
            "transaction_count": int(rng.poisson(min(age / 15, 40))),
            "message_spam_score": float(rng.beta(1.2, 12)),
            "complaint_similarity": float(rng.beta(6, 3)) if brigaded else float(rng.beta(2, 6)),
            "payment_complaint_share": float(rng.beta(1.5, 3)),
            "reporter_credibility": float(rng.beta(2, 5)) if brigaded else float(rng.beta(4, 4)),
            "lookalike_accounts": 0 if rng.random() < 0.97 else 1,
            "profile_risk": float(rng.beta(1.5, 9)),
        })
    return rows


def _fraud_rows(rng: np.random.Generator, n: int) -> list[dict]:
    rows = []
    for i in range(n):
        quiet = i % 6 == 0  # real fraud that only one person has reported so far
        total = 1 if quiet else int(rng.integers(2, 16))
        age = math.exp(rng.uniform(math.log(0.5), math.log(120)))
        rows.append({
            "total_reports": total,
            "unique_reporters": max(1, total - int(rng.integers(0, 2))),
            "reports_last_7d": int(rng.integers(max(1, total // 2), total + 1)),
            "max_reports_24h": int(rng.integers(1, max(2, total // 2 + 1))),
            "previous_confirmed_reports": int(rng.poisson(1.2)),
            "previous_dismissed_reports": int(rng.poisson(0.5)),
            "previous_violation": float(rng.random() < 0.4),
            "account_age_days": age,
            "job_posting_frequency": float(rng.gamma(1.2, 1.0)) if rng.random() < 0.6 else float(rng.uniform(6, 30)),
            "proposal_frequency": float(rng.gamma(2, 3.0)) if rng.random() < 0.5 else float(rng.uniform(8, 40)),
            "completed_jobs": int(rng.poisson(1.0)),
            "transaction_count": int(rng.poisson(2.0)),
            "message_spam_score": float(rng.beta(4, 3)),
            "complaint_similarity": float(rng.beta(4, 3)),
            "payment_complaint_share": float(rng.beta(4, 2)),
            "reporter_credibility": float(rng.beta(5, 3)),
            "lookalike_accounts": int(rng.poisson(0.6)),
            "profile_risk": float(rng.beta(4, 3)),
        })
        if quiet:  # the other signals have to carry these
            rows[-1]["message_spam_score"] = float(rng.beta(6, 2))
            rows[-1]["profile_risk"] = float(rng.beta(6, 2))
    return rows


def _normal_activity_rows(rng: np.random.Generator, n: int) -> list[dict]:
    rows = []
    for _ in range(n):
        age = math.exp(rng.uniform(math.log(2), math.log(1200)))
        filed = int(rng.poisson(0.4))
        rows.append({
            "reports_last_7d": int(rng.poisson(0.15)),
            "max_reports_24h": int(rng.random() < 0.15),
            "job_posting_frequency": float(rng.gamma(1.5, 1.2)),
            "proposal_frequency": float(rng.gamma(1.5, 2.0)),
            "messages_per_day": float(rng.gamma(1.5, 1.5)),
            "reports_filed": filed,
            "reports_filed_dismissed_share": float(rng.beta(1.5, 4)) if filed else 0.0,
            "lookalike_accounts": 0,
            "account_age_days": age,
        })
    return rows


# ── Analyzer ──────────────────────────────────────────────────────────────────

_EMAIL_STEM = re.compile(r"[^a-z]")


def _email_stem(email: str) -> str:
    local = (email or "").split("@")[0].lower()
    return _EMAIL_STEM.sub("", local)


class ReportAnalyzer:
    def __init__(self, snap: Snapshot, fraud: FraudDetector, seed: int = 7) -> None:
        self.snap = snap
        self.fraud = fraud
        rng = np.random.default_rng(seed)
        self.reports = sorted(snap.user_reports, key=lambda r: r.created_at)
        for r in self.reports:
            r.resolved_at = as_utc(r.resolved_at)

        self.reports_against: dict[int, list] = defaultdict(list)
        self.reports_by: dict[int, list] = defaultdict(list)
        for r in self.reports:
            self.reports_against[r.reported_user_id].append(r)
            self.reports_by[r.reporter_id].append(r)

        # 1. Report type classifier
        self.classifier = ReportClassifier(self.reports, rng)
        self.predictions = {r.id: self.classifier.predict(r.description) for r in self.reports}

        # Shared helpers
        self._complaint_vectorizer = TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True).fit(
            [t for texts in _CORPUS_TEMPLATES.values() for t in texts] + [r.description for r in self.reports]
        )
        self._lookalikes = self._find_lookalikes()

        # 3. Supervised risk model: synthetic bootstrap + admin-verified reports
        legit, fraud_rows = _legit_rows(rng, 500), _fraud_rows(rng, 300)
        verified = [r for r in self.reports if r.confirmed is not None]
        verified_rows = [self._features(r.reported_user_id, as_of=r.created_at, include_report_id=r.id) for r in verified]
        X = _vectorize(legit + fraud_rows + verified_rows, FEATURES)
        y = np.array([0] * len(legit) + [1] * len(fraud_rows) + [int(bool(r.confirmed)) for r in verified])
        flip = rng.random(len(legit) + len(fraud_rows)) < 0.03  # label noise keeps probabilities soft
        y[: len(flip)] = np.where(flip, 1 - y[: len(flip)], y[: len(flip)])
        weights = np.array([1.0] * (len(legit) + len(fraud_rows)) + [CONFIRMED_LABEL_WEIGHT] * len(verified))
        self.risk_model, self.risk_model_name = _make_classifier()
        self.risk_model.fit(X, y, sample_weight=weights)
        self.n_verified = len(verified)
        self.n_synthetic = len(legit) + len(fraud_rows)

        # 2. Anomaly model over account activity
        normal = _normal_activity_rows(rng, 600)
        self._activity = {uid: self._activity_features(uid) for uid in snap.users if snap.users[uid].role != "admin"}
        real = list(self._activity.values())
        self.scaler = StandardScaler().fit(_vectorize(normal + real, ANOMALY_FEATURES))
        self.isolation = IsolationForest(n_estimators=200, contamination="auto", random_state=seed)
        self.isolation.fit(self.scaler.transform(_vectorize(normal, ANOMALY_FEATURES)))

        # Score every reported user once
        self.user_analysis: dict[int, dict] = {}
        for uid in self.reports_against:
            if uid in snap.users:
                self.user_analysis[uid] = self._analyze_user(uid)

    # ── Feature extraction ────────────────────────────────────────────────

    def _find_lookalikes(self) -> dict[int, int]:
        """Other accounts sharing a phone number or a near-identical email name (multi-accounting)."""
        by_key: dict[str, set[int]] = defaultdict(set)
        for u in self.snap.users.values():
            stem = _email_stem(u.email)
            if len(stem) >= 4:
                by_key[f"email:{stem}"].add(u.id)
            phone = re.sub(r"\D", "", u.phone_number or "")
            if len(phone) >= 8:
                by_key[f"phone:{phone[-10:]}"].add(u.id)
        counts: Counter = Counter()
        for ids in by_key.values():
            if len(ids) > 1:
                for uid in ids:
                    counts[uid] += len(ids) - 1
        return dict(counts)

    def _complaint_similarity(self, reports: list) -> float:
        texts = [r.description for r in reports if r.description]
        if len(texts) < 2:
            return 0.0
        m = self._complaint_vectorizer.transform(texts)
        sims = (m @ m.T).toarray()
        n = len(texts)
        return float((sims.sum() - np.trace(sims)) / (n * (n - 1)))

    def _reporter_credibility(self, reporter_id: int, as_of: datetime) -> float:
        """Smoothed share of the reporter's earlier, resolved reports that were confirmed."""
        past = [r for r in self.reports_by.get(reporter_id, [])
                if r.confirmed is not None and r.resolved_at is not None and r.resolved_at <= as_of]
        confirmed = sum(1 for r in past if r.confirmed)
        return (confirmed + 1) / (len(past) + 2)

    def _message_spam_score(self, user_id: int) -> float:
        f = self.fraud.features.get(user_id)
        if not f:
            return 0.0
        n_messages = self.fraud.evidence.get(user_id, {}).get("n_messages", 0)
        sim = f["message_similarity"] if n_messages >= 3 else 0.0
        return min(1.0, 0.3 * f["scam_phrase_hits"] + 0.25 * f["contact_leak_hits"] + 0.4 * sim)

    def _features(self, user_id: int, as_of: datetime | None = None, include_report_id: int | None = None) -> dict:
        """Risk-model features for a reported user, using only information available at `as_of`."""
        snap = self.snap
        as_of = as_of or snap.now
        user = snap.users[user_id]
        against = [r for r in self.reports_against.get(user_id, [])
                   if r.created_at <= as_of or r.id == include_report_id]
        resolved_before = [r for r in self.reports_against.get(user_id, [])
                           if r.confirmed is not None and r.resolved_at is not None and r.resolved_at < as_of
                           and r.id != include_report_id]
        age = max((as_of - user.created_at).total_seconds() / 86400, 0.01)
        jobs = [j for j in snap.jobs.values() if j.buyer_id == user_id and j.created_at <= as_of]
        proposals = [p for p in snap.proposals_by_freelancer.get(user_id, []) if p.created_at <= as_of]
        completed = sum(1 for p in proposals if p.status == "accepted")
        completed += sum(1 for j in jobs if j.id in snap.filled_job_ids)
        transactions = [t for t in snap.transactions_by_user.get(user_id, []) if t.created_at <= as_of]
        payment_share = (
            sum(1 for r in against if self.predictions[r.id]["predicted"] == "payment_scam") / len(against)
            if against else 0.0
        )
        confirmed_before = sum(1 for r in resolved_before if r.confirmed)
        is_live = as_of >= snap.now
        return {
            "total_reports": len(against),
            "unique_reporters": len({r.reporter_id for r in against}),
            "reports_last_7d": sum(1 for r in against if r.created_at >= as_of - timedelta(days=7)),
            "max_reports_24h": _max_in_window([r.created_at for r in against]) if against else 0,
            "previous_confirmed_reports": confirmed_before,
            "previous_dismissed_reports": sum(1 for r in resolved_before if not r.confirmed),
            # Live scoring also knows about warnings/suspensions; training rows only see earlier outcomes
            "previous_violation": float(confirmed_before > 0 or (is_live and (user.warning_count or 0) > 0)),
            "account_age_days": age,
            "job_posting_frequency": len(jobs) / max(age, 1) * 30,
            "proposal_frequency": len(proposals) / max(age, 1) * 30,
            "completed_jobs": completed,
            "transaction_count": len(transactions),
            "message_spam_score": self._message_spam_score(user_id),
            "complaint_similarity": self._complaint_similarity(against),
            "payment_complaint_share": payment_share,
            "reporter_credibility": (
                float(np.mean([self._reporter_credibility(r.reporter_id, as_of) for r in against])) if against else 0.5
            ),
            "lookalike_accounts": self._lookalikes.get(user_id, 0),
            "profile_risk": self.fraud.reports.get(user_id, {}).get("risk_score", 0) / 100,
        }

    def _activity_features(self, user_id: int) -> dict:
        snap = self.snap
        user = snap.users[user_id]
        age = max((snap.now - user.created_at).total_seconds() / 86400, 0.01)
        against = self.reports_against.get(user_id, [])
        filed = self.reports_by.get(user_id, [])
        filed_resolved = [r for r in filed if r.confirmed is not None]
        jobs = [j for j in snap.jobs.values() if j.buyer_id == user_id]
        proposals = snap.proposals_by_freelancer.get(user_id, [])
        messages = snap.messages_by_sender.get(user_id, [])
        return {
            "reports_last_7d": sum(1 for r in against if r.created_at >= snap.now - timedelta(days=7)),
            "max_reports_24h": _max_in_window([r.created_at for r in against]) if against else 0,
            "job_posting_frequency": len(jobs) / max(age, 1) * 30,
            "proposal_frequency": len(proposals) / max(age, 1) * 30,
            "messages_per_day": len(messages) / max(age, 1),
            "reports_filed": len(filed),
            "reports_filed_dismissed_share": (
                sum(1 for r in filed_resolved if not r.confirmed) / len(filed_resolved) if filed_resolved else 0.0
            ),
            "lookalike_accounts": self._lookalikes.get(user_id, 0),
            "account_age_days": age,
        }

    # ── Scoring & explanations ────────────────────────────────────────────

    def _signals(self, user_id: int, f: dict) -> list[dict]:
        signals: list[dict] = []

        def signal(code: str, message: str, severity: float) -> None:
            signals.append({"code": code, "message": message, "severity": severity})

        against = self.reports_against.get(user_id, [])
        type_counts = Counter(self.predictions[r.id]["predicted"] for r in against)
        if f["unique_reporters"] >= 3:
            signal("many_reporters", f"Reported by {f['unique_reporters']} different users", 0.3)
        coordinated = f["complaint_similarity"] >= 0.5 and f["reporter_credibility"] < 0.45 and len(against) >= 2
        if f["complaint_similarity"] >= 0.25 and len(against) >= 2 and not coordinated:
            signal("similar_complaints", f"Multiple similar complaints ({f['complaint_similarity']:.0%} text overlap)", 0.25)
        if type_counts["payment_scam"] >= 2:
            signal("payment_complaints", f"Repeated payment-related complaints ({type_counts['payment_scam']})", 0.35)
        if f["max_reports_24h"] >= 3:
            signal("report_burst", f"{f['max_reports_24h']} reports within 24 hours", 0.2)
        if f["previous_confirmed_reports"] >= 1:
            signal("confirmed_before", f"{f['previous_confirmed_reports']} earlier report(s) were confirmed by an admin", 0.4)
        if f["previous_violation"]:
            signal("previous_violation", "Has a previous violation (warning or suspension)", 0.25)
        if f["account_age_days"] < 7:
            signal("new_account", f"Account is only {f['account_age_days']:.0f} day(s) old", 0.15)
        if f["message_spam_score"] >= 0.5:
            phrases = self.fraud.evidence.get(user_id, {}).get("scam_phrases", [])
            shown = f": {', '.join(chr(34) + p + chr(34) for p in phrases[:3])}" if phrases else ""
            signal("scam_language", f"Messages contain fraud-related language{shown}", 0.35)
        suspicious_jobs = [j for j in self.snap.jobs.values()
                           if j.buyer_id == user_id and find_scam_phrases(f"{j.title} {j.description or ''}")]
        if suspicious_jobs:
            signal("suspicious_job", f"Suspicious job description in \"{suspicious_jobs[0].title}\"", 0.3)
        if f["lookalike_accounts"] >= 1:
            signal("lookalike_accounts", f"{f['lookalike_accounts']} look-alike account(s) (same phone or email name)", 0.3)
        if f["job_posting_frequency"] >= 10:
            signal("job_spam", f"Unusually many job posts ({f['job_posting_frequency']:.0f} per month)", 0.2)
        if f["profile_risk"] >= 0.65:
            signal("profile_risk", f"Fraud detection already rates this account high risk ({f['profile_risk']:.0%})", 0.3)
        # Signals that lower the risk are shown too, so the admin sees both sides
        if coordinated:
            signal("coordinated_reports",
                   f"Near-identical complaints ({f['complaint_similarity']:.0%} overlap) from reporters with rejected reports: possible coordinated reporting",
                   -0.3)
        elif f["reporter_credibility"] < 0.45 and f["total_reports"] >= 2:
            signal("low_credibility", "Reporters have a history of rejected reports", -0.15)
        if f["account_age_days"] >= 60 and f["completed_jobs"] >= 2 and f["previous_confirmed_reports"] == 0:
            signal("good_history",
                   f"Established account ({f['account_age_days']:.0f} days, {f['completed_jobs']} completed jobs) with no confirmed violations",
                   -0.15)
        if f["previous_dismissed_reports"] >= 2 and f["previous_confirmed_reports"] == 0:
            signal("dismissed_before", f"{f['previous_dismissed_reports']} earlier reports were dismissed", -0.1)
        return sorted(signals, key=lambda s: s["severity"], reverse=True)

    def _analyze_user(self, user_id: int) -> dict:
        f = self._features(user_id)
        supervised = float(self.risk_model.predict_proba(_vectorize([f], FEATURES))[0, 1])
        activity = self._activity[user_id] if user_id in self._activity else self._activity_features(user_id)
        decision = float(self.isolation.decision_function(self.scaler.transform(_vectorize([activity], ANOMALY_FEATURES)))[0])
        anomaly = _sigmoid(-decision * 12)
        signals = self._signals(user_id, f)
        rules = min(1.0, max(0.0, sum(s["severity"] for s in signals)))
        risk = BLEND["supervised"] * supervised + BLEND["anomaly"] * anomaly + BLEND["rules"] * rules
        level = "high" if risk >= HIGH_RISK else "medium" if risk >= MEDIUM_RISK else "low"
        recommendation = {
            "high": "High risk: review required. Consider suspending after checking the evidence.",
            "medium": "Medium risk: investigate. A warning may be appropriate.",
            "low": "Low risk: likely a misunderstanding. Consider dismissing after a quick check.",
        }[level]
        suggested_action = {"high": "suspend", "medium": "warn", "low": "dismiss"}[level]
        return {
            "risk_score": round(risk * 100),
            "risk_level": level,
            "recommendation": recommendation,
            "suggested_action": suggested_action,
            "supervised_score": round(supervised * 100),
            "anomaly_score": round(anomaly * 100),
            "rule_score": round(rules * 100),
            "signals": signals,
            "features": {
                "total_reports": f["total_reports"],
                "unique_reporters": f["unique_reporters"],
                "previous_confirmed_reports": f["previous_confirmed_reports"],
                "previous_dismissed_reports": f["previous_dismissed_reports"],
                "account_age_days": round(f["account_age_days"], 1),
                "job_posting_frequency": round(f["job_posting_frequency"], 1),
                "completed_jobs": f["completed_jobs"],
                "transaction_count": f["transaction_count"],
                "message_spam_score": round(f["message_spam_score"], 2),
                "complaint_similarity": round(f["complaint_similarity"], 2),
                "reporter_credibility": round(f["reporter_credibility"], 2),
                "lookalike_accounts": f["lookalike_accounts"],
                "previous_violation": bool(f["previous_violation"]),
                "profile_risk": round(f["profile_risk"] * 100),
            },
        }

    # ── Public API ────────────────────────────────────────────────────────

    def analysis(self, report) -> dict:
        """ML analysis for one report (mostly about the reported user, plus the report's own text)."""
        base = self.user_analysis.get(report.reported_user_id)
        if base is None:
            base = self._analyze_user(report.reported_user_id)
        prediction = self.predictions.get(report.id) or self.classifier.predict(report.description)
        reporter_reports = self.reports_by.get(report.reporter_id, [])
        reporter_resolved = [r for r in reporter_reports if r.confirmed is not None]
        return {
            **base,
            "category": {
                **prediction,
                "reported_as": report.category,
                "matches_reporter": prediction["predicted"] == report.category,
            },
            "reporter": {
                "reports_filed": len(reporter_reports),
                "confirmed": sum(1 for r in reporter_resolved if r.confirmed),
                "dismissed": sum(1 for r in reporter_resolved if not r.confirmed),
                "credibility": round(self._reporter_credibility(report.reporter_id, self.snap.now) * 100),
            },
        }

    def classify(self, text: str) -> dict:
        return self.classifier.predict(text)

    @property
    def model_info(self) -> dict:
        return {
            "classifier": "TF-IDF + Logistic Regression",
            "anomaly_model": "Isolation Forest",
            "risk_model": self.risk_model_name,
            "verified_reports": self.n_verified,
            "synthetic_samples": self.n_synthetic,
            "classifier_labelled_reports": self.classifier.n_labelled,
            "classifier_synthetic_texts": self.classifier.n_synthetic,
        }
