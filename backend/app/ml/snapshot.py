"""
In-memory, read-only copy of the data the ML models train on.

Rows are copied into plain namespaces (not ORM objects) so cached models never
touch a closed or expired SQLAlchemy session.
"""

from collections import defaultdict
from dataclasses import dataclass, field
from datetime import datetime, timezone
from types import SimpleNamespace

from sqlalchemy.orm import Session

from app.ml.text import normalize_category, tokenize
from app.models import Gig, Job, Message, Proposal, Review, User, UserReport, Wallet, WalletTransaction

_SENSITIVE_COLUMNS = {"hashed_password", "verification_token", "reset_token", "reset_token_expires"}

# Bayesian priors so that one lucky (or unlucky) proposal doesn't dominate
ACCEPTANCE_PRIOR, ACCEPTANCE_STRENGTH = 0.3, 4.0
RATING_PRIOR, RATING_STRENGTH = 4.0, 3.0


def as_utc(dt: datetime | None) -> datetime | None:
    if dt is None:
        return None
    return dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt


def _records(db: Session, model, now: datetime) -> list[SimpleNamespace]:
    columns = [c.name for c in model.__table__.columns if c.name not in _SENSITIVE_COLUMNS]
    rows = []
    for obj in db.query(model).all():
        row = SimpleNamespace(**{c: getattr(obj, c) for c in columns})
        if hasattr(row, "created_at"):
            row.created_at = as_utc(row.created_at) or now
        rows.append(row)
    return rows


@dataclass
class FreelancerStats:
    n_proposals: int = 0
    n_accepted: int = 0
    n_rejected: int = 0
    acceptance_rate: float = ACCEPTANCE_PRIOR      # smoothed
    n_reviews: int = 0
    avg_rating: float | None = None                # raw average, None if no reviews
    rating_score: float = (RATING_PRIOR - 1) / 4   # smoothed, scaled 0–1
    categories: set[str] = field(default_factory=set)
    accepted_job_ids: list[int] = field(default_factory=list)


@dataclass
class Snapshot:
    now: datetime
    users: dict[int, SimpleNamespace]
    jobs: dict[int, SimpleNamespace]
    proposals: list[SimpleNamespace]
    reviews: list[SimpleNamespace]
    gigs: list[SimpleNamespace]
    messages: list[SimpleNamespace]
    user_reports: list[SimpleNamespace] = field(default_factory=list)
    # wallet transactions keyed by the wallet owner's user id
    transactions_by_user: dict[int, list] = field(default_factory=dict)

    def __post_init__(self) -> None:
        self.gigs_by_user: dict[int, list] = defaultdict(list)
        self.proposals_by_job: dict[int, list] = defaultdict(list)
        self.proposals_by_freelancer: dict[int, list] = defaultdict(list)
        self.reviews_by_freelancer: dict[int, list] = defaultdict(list)
        self.reviews_by_buyer: dict[int, list] = defaultdict(list)
        self.messages_by_sender: dict[int, list] = defaultdict(list)
        self.reviewed_proposal_ids: dict[int, SimpleNamespace] = {}

        for g in self.gigs:
            self.gigs_by_user[g.user_id].append(g)
        for p in self.proposals:
            self.proposals_by_job[p.job_id].append(p)
            self.proposals_by_freelancer[p.freelancer_id].append(p)
        for r in self.reviews:
            self.reviews_by_freelancer[r.freelancer_id].append(r)
            self.reviews_by_buyer[r.buyer_id].append(r)
            self.reviewed_proposal_ids[r.proposal_id] = r
        for m in self.messages:
            self.messages_by_sender[m.sender_id].append(m)

        self.filled_job_ids = {p.job_id for p in self.proposals if p.status == "accepted"}
        self._stats_memo: dict[int, FreelancerStats] = {}

    # ── Per-freelancer aggregates ─────────────────────────────────────────

    def freelancer_stats(
        self,
        user_id: int,
        before: datetime | None = None,
        exclude_proposal_id: int | None = None,
    ) -> FreelancerStats:
        """
        Track record of a freelancer. With `before`/`exclude_proposal_id` the
        stats only use earlier history, so training rows don't leak their own label.
        """
        memoize = before is None and exclude_proposal_id is None
        if memoize and user_id in self._stats_memo:
            return self._stats_memo[user_id]

        proposals = [
            p for p in self.proposals_by_freelancer.get(user_id, [])
            if p.id != exclude_proposal_id and (before is None or p.created_at < before)
        ]
        reviews = [
            r for r in self.reviews_by_freelancer.get(user_id, [])
            if r.proposal_id != exclude_proposal_id and (before is None or r.created_at < before)
        ]
        accepted = [p for p in proposals if p.status == "accepted"]
        n_rejected = sum(1 for p in proposals if p.status == "rejected")
        decided = len(accepted) + n_rejected

        stats = FreelancerStats(
            n_proposals=len(proposals),
            n_accepted=len(accepted),
            n_rejected=n_rejected,
            acceptance_rate=(len(accepted) + ACCEPTANCE_PRIOR * ACCEPTANCE_STRENGTH) / (decided + ACCEPTANCE_STRENGTH),
            n_reviews=len(reviews),
            avg_rating=(sum(r.rating for r in reviews) / len(reviews)) if reviews else None,
            accepted_job_ids=[p.job_id for p in accepted],
        )
        smoothed = (sum(r.rating for r in reviews) + RATING_PRIOR * RATING_STRENGTH) / (len(reviews) + RATING_STRENGTH)
        stats.rating_score = (smoothed - 1) / 4

        for p in accepted:
            job = self.jobs.get(p.job_id)
            if job and job.category:
                stats.categories.add(normalize_category(job.category))
        for g in self.gigs_by_user.get(user_id, []):
            if g.category:
                stats.categories.add(normalize_category(g.category))

        if memoize:
            self._stats_memo[user_id] = stats
        return stats

    def profile_completeness(self, user_id: int) -> float:
        user = self.users.get(user_id)
        if user is None:
            return 0.0
        checks = [
            len(tokenize(user.bio)) >= 8,
            bool(user.skills),
            bool(user.tagline),
            bool(user.profile_pic),
            bool(user.is_verified),
            user.role != "freelancer" or bool(self.gigs_by_user.get(user_id)),
        ]
        return sum(checks) / len(checks)


def load_snapshot(db: Session) -> Snapshot:
    now = datetime.now(timezone.utc)
    return Snapshot(
        now=now,
        users={u.id: u for u in _records(db, User, now)},
        jobs={j.id: j for j in _records(db, Job, now)},
        proposals=_records(db, Proposal, now),
        reviews=_records(db, Review, now),
        gigs=_records(db, Gig, now),
        messages=_records(db, Message, now),
        user_reports=_records(db, UserReport, now),
        transactions_by_user=_transactions_by_user(db, now),
    )


def _transactions_by_user(db: Session, now: datetime) -> dict[int, list]:
    owner = {w.id: w.user_id for w in db.query(Wallet).all()}
    by_user: dict[int, list] = defaultdict(list)
    for t in _records(db, WalletTransaction, now):
        if t.wallet_id in owner:
            by_user[owner[t.wallet_id]].append(t)
    return dict(by_user)
