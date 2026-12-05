from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field

from app.core.dependencies import CurrentUser, DbDep
from app.models.job import Job
from app.models.user import User
from app.models.user_report import UserReport
from app.schemas.user_report import (
    ADMIN_ACTIONS,
    REPORT_CATEGORIES,
    ReportDecision,
    UserReportCreate,
    UserReportOut,
)
from app.services.ml_service import MLService

router = APIRouter(tags=["user reports"])


def _out(db, report: UserReport) -> UserReportOut:
    out = UserReportOut.model_validate(report)
    reporter = db.get(User, report.reporter_id)
    reported = db.get(User, report.reported_user_id)
    job = db.get(Job, report.job_id) if report.job_id else None
    out.reporter_name = reporter.name if reporter else None
    out.reported_user_name = reported.name if reported else None
    out.reported_user_role = reported.role if reported else None
    out.job_title = job.title if job else None
    return out


def _require_admin(user: User) -> None:
    if user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only administrators can review user reports.")


def _report_or_404(db, report_id: int) -> UserReport:
    report = db.get(UserReport, report_id)
    if report is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="This report could not be found.")
    return report


# ── Users: file and track reports ─────────────────────────────────────────────

@router.post("/reports/", response_model=UserReportOut, status_code=201)
def create_report(payload: UserReportCreate, current_user: CurrentUser, db: DbDep) -> UserReportOut:
    if current_user.role not in ("buyer", "freelancer"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only buyer and freelancer accounts can report users.")
    if payload.category not in REPORT_CATEGORIES:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Please choose a valid report reason.")
    if payload.reported_user_id == current_user.id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="You cannot report yourself.")
    reported = db.get(User, payload.reported_user_id)
    if reported is None or reported.role == "admin":
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="The user you are trying to report could not be found.")
    if payload.job_id is not None and db.get(Job, payload.job_id) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="The related job could not be found.")
    duplicate = (
        db.query(UserReport)
        .filter(
            UserReport.reporter_id == current_user.id,
            UserReport.reported_user_id == payload.reported_user_id,
            UserReport.status != "resolved",
        )
        .first()
    )
    if duplicate:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You already have an open report against this user. An admin is reviewing it.",
        )

    report = UserReport(
        reporter_id=current_user.id,
        reported_user_id=payload.reported_user_id,
        job_id=payload.job_id,
        category=payload.category,
        description=payload.description.strip(),
        evidence=(payload.evidence or "").strip() or None,
        status="open",
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    MLService.invalidate()
    return _out(db, report)


class ClassifyRequest(BaseModel):
    text: str = Field(max_length=3000)


@router.post("/reports/classify")
def classify_report_text(payload: ClassifyRequest, current_user: CurrentUser, db: DbDep) -> dict:
    """Live suggestion of the report type while the user is typing (TF-IDF + Logistic Regression)."""
    if len(payload.text.strip()) < 15:
        return {"predicted": None, "confidence": 0, "probabilities": {}}
    return MLService.models(db).report_analyzer.classify(payload.text)


@router.get("/reports/mine", response_model=list[UserReportOut])
def my_reports(current_user: CurrentUser, db: DbDep) -> list[UserReportOut]:
    reports = (
        db.query(UserReport)
        .filter(UserReport.reporter_id == current_user.id)
        .order_by(UserReport.created_at.desc())
        .all()
    )
    return [_out(db, r) for r in reports]


# ── Admins: ML-prioritised review queue ───────────────────────────────────────

@router.get("/admin/reports/")
def report_queue(current_user: CurrentUser, db: DbDep) -> dict:
    """All reports with their ML risk, open ones first and the riskiest at the top."""
    _require_admin(current_user)
    analyzer = MLService.models(db).report_analyzer
    items = []
    for report in db.query(UserReport).all():
        analysis = analyzer.analysis(report)
        items.append({
            "report": _out(db, report).model_dump(),
            "risk_score": analysis["risk_score"],
            "risk_level": analysis["risk_level"],
            "suggested_action": analysis["suggested_action"],
            "predicted_category": analysis["category"]["predicted"],
            "category_confidence": analysis["category"]["confidence"],
            "total_reports": analysis["features"]["total_reports"],
            "top_signals": [s["message"] for s in analysis["signals"] if s["severity"] > 0][:2],
        })
    status_order = {"open": 0, "investigating": 0, "resolved": 1}
    items.sort(key=lambda i: (status_order.get(i["report"]["status"], 2), -i["risk_score"]))
    unresolved = [i for i in items if i["report"]["status"] != "resolved"]
    return {
        "summary": {
            "open": sum(1 for i in items if i["report"]["status"] == "open"),
            "investigating": sum(1 for i in items if i["report"]["status"] == "investigating"),
            "resolved": sum(1 for i in items if i["report"]["status"] == "resolved"),
            "high_risk_open": sum(1 for i in unresolved if i["risk_level"] == "high"),
            "suspended_users": db.query(User).filter(User.is_suspended.is_(True)).count(),
        },
        "model_info": analyzer.model_info,
        "items": items,
    }


@router.get("/admin/reports/{report_id}")
def report_detail(report_id: int, current_user: CurrentUser, db: DbDep) -> dict:
    _require_admin(current_user)
    report = _report_or_404(db, report_id)
    analyzer = MLService.models(db).report_analyzer
    reported = db.get(User, report.reported_user_id)
    reporter = db.get(User, report.reporter_id)
    others = (
        db.query(UserReport)
        .filter(UserReport.reported_user_id == report.reported_user_id, UserReport.id != report.id)
        .order_by(UserReport.created_at.desc())
        .all()
    )
    return {
        "report": _out(db, report).model_dump(),
        "analysis": analyzer.analysis(report),
        "reported_user": {
            "id": reported.id, "name": reported.name, "email": reported.email, "role": reported.role,
            "created_at": reported.created_at, "is_verified": reported.is_verified,
            "is_suspended": reported.is_suspended, "warning_count": reported.warning_count,
        } if reported else None,
        "reporter": {"id": reporter.id, "name": reporter.name, "email": reporter.email, "role": reporter.role} if reporter else None,
        "other_reports": [_out(db, r).model_dump() for r in others],
        "model_info": analyzer.model_info,
    }


@router.put("/admin/reports/{report_id}/investigate")
def start_investigation(report_id: int, current_user: CurrentUser, db: DbDep) -> UserReportOut:
    _require_admin(current_user)
    report = _report_or_404(db, report_id)
    if report.status == "resolved":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="This report has already been resolved.")
    report.status = "investigating"
    db.commit()
    return _out(db, report)


@router.post("/admin/reports/{report_id}/decision")
def decide_report(report_id: int, payload: ReportDecision, current_user: CurrentUser, db: DbDep) -> UserReportOut:
    """The admin's final decision. It is also the label the risk model learns from."""
    _require_admin(current_user)
    if payload.action not in ADMIN_ACTIONS:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Choose Dismiss, Warn or Suspend.")
    if payload.final_category is not None and payload.final_category not in REPORT_CATEGORIES:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Please choose a valid report type.")
    report = _report_or_404(db, report_id)
    if report.status == "resolved":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="This report has already been resolved.")

    reported = db.get(User, report.reported_user_id)
    report.status = "resolved"
    report.admin_action = payload.action
    report.admin_note = (payload.note or "").strip() or None
    report.confirmed = payload.action in ("warn", "suspend")
    report.final_category = payload.final_category or report.category
    report.resolved_at = datetime.now(timezone.utc)
    if reported is not None:
        if payload.action == "warn":
            reported.warning_count = (reported.warning_count or 0) + 1
        elif payload.action == "suspend":
            reported.warning_count = (reported.warning_count or 0) + 1
            reported.is_suspended = True
    db.commit()
    MLService.invalidate()
    return _out(db, report)


@router.put("/admin/users/{user_id}/unsuspend")
def lift_suspension(user_id: int, current_user: CurrentUser, db: DbDep) -> dict:
    _require_admin(current_user)
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="This user could not be found.")
    user.is_suspended = False
    db.commit()
    MLService.invalidate()
    return {"id": user.id, "is_suspended": False}
