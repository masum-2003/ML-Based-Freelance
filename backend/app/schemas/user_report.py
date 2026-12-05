from datetime import datetime

from pydantic import BaseModel, Field

REPORT_CATEGORIES = ("payment_scam", "fake_account", "fake_job", "harassment", "other")
ADMIN_ACTIONS = ("dismiss", "warn", "suspend")


class UserReportCreate(BaseModel):
    reported_user_id: int
    category: str
    description: str = Field(min_length=20, max_length=3000)
    evidence: str | None = Field(default=None, max_length=2000)
    job_id: int | None = None


class UserReportOut(BaseModel):
    id: int
    reporter_id: int
    reported_user_id: int
    job_id: int | None = None
    category: str
    description: str
    evidence: str | None = None
    status: str
    admin_action: str | None = None
    admin_note: str | None = None
    confirmed: bool | None = None
    final_category: str | None = None
    created_at: datetime | None = None
    resolved_at: datetime | None = None
    reporter_name: str | None = None
    reported_user_name: str | None = None
    reported_user_role: str | None = None
    job_title: str | None = None

    model_config = {"from_attributes": True}


class ReportDecision(BaseModel):
    action: str
    note: str | None = Field(default=None, max_length=2000)
    # The admin may correct the report type; it becomes a training label for the classifier
    final_category: str | None = None
