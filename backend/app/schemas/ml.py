from datetime import datetime
from typing import Literal

from pydantic import BaseModel

from app.schemas.job import JobOut
from app.schemas.proposal import ProposalOut


# ── Job & talent matching ─────────────────────────────────────────────────────

class MatchDetails(BaseModel):
    score: int                      # 0–100
    components: dict[str, int]      # skills / text / history / category / reputation, 0–100
    matched_skills: list[str]
    missing_skills: list[str]
    reasons: list[str]


class RecommendedJob(MatchDetails):
    job: JobOut


class RecommendedJobsOut(BaseModel):
    recommendations: list[RecommendedJob]
    suggested_searches: list[str]


class FreelancerSummary(BaseModel):
    id: int
    name: str
    tagline: str | None = None
    skills: str | None = None
    profile_pic: str | None = None
    average_rating: float | None = None
    review_count: int = 0
    jobs_completed: int = 0


class RecommendedFreelancer(MatchDetails):
    freelancer: FreelancerSummary
    has_applied: bool


# ── Proposal ranking ──────────────────────────────────────────────────────────

class ProposalFactor(BaseModel):
    key: str
    label: str
    value: int       # 0–100, higher is better
    impact: float    # contribution to the model's log-odds vs. an average proposal


class RankedProposal(ProposalOut):
    rank: int
    match_percent: int
    success_probability: float
    is_top_pick: bool
    factors: list[ProposalFactor]
    highlights: list[str]
    concerns: list[str]
    review_rating: int | None = None


class RankedProposalsOut(BaseModel):
    proposals: list[RankedProposal]
    model_info: dict


# ── Fraud detection ───────────────────────────────────────────────────────────

class FraudFlag(BaseModel):
    code: str
    message: str
    severity: float


class FraudReport(BaseModel):
    user_id: int
    name: str
    email: str
    role: str
    created_at: datetime | None = None
    risk_score: int            # 0–100 blended
    risk_level: Literal["low", "medium", "high"]
    supervised_score: int
    anomaly_score: int
    rule_score: int
    flags: list[FraudFlag]
    label: str | None = None
    signals: dict


class FraudOverview(BaseModel):
    model_info: dict
    summary: dict[str, int]
    reports: list[FraudReport]


class FraudLabelUpdate(BaseModel):
    label: Literal["fraud", "legit"] | None
