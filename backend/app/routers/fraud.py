from fastapi import APIRouter, HTTPException, status

from app.core.dependencies import CurrentUser, DbDep
from app.repositories.user_repo import UserRepository
from app.schemas.ml import FraudLabelUpdate, FraudOverview, FraudReport
from app.services.ml_service import MLService

router = APIRouter(prefix="/admin/fraud", tags=["fraud detection"])


def _require_admin(user) -> None:
    if user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only administrators can access fraud detection.")


def _report_or_404(db, user_id: int) -> FraudReport:
    report = MLService.models(db).fraud.reports.get(user_id)
    if report is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No fraud report is available for this user.")
    return FraudReport(**report)


@router.get("/", response_model=FraudOverview)
def fraud_overview(current_user: CurrentUser, db: DbDep) -> FraudOverview:
    """Every non-admin account with its risk score, highest risk first."""
    _require_admin(current_user)
    detector = MLService.models(db).fraud
    reports = detector.all_reports()
    summary = {level: sum(1 for r in reports if r["risk_level"] == level) for level in ("high", "medium", "low")}
    summary["confirmed_fraud"] = sum(1 for r in reports if r["label"] == "fraud")
    summary["total"] = len(reports)
    return FraudOverview(
        model_info=detector.model_info,
        summary=summary,
        reports=[FraudReport(**r) for r in reports],
    )


@router.get("/{user_id}", response_model=FraudReport)
def fraud_report(user_id: int, current_user: CurrentUser, db: DbDep) -> FraudReport:
    _require_admin(current_user)
    return _report_or_404(db, user_id)


@router.put("/{user_id}/label", response_model=FraudReport)
def set_fraud_label(user_id: int, payload: FraudLabelUpdate, current_user: CurrentUser, db: DbDep) -> FraudReport:
    """Record an admin verdict. Verdicts become training labels for the supervised model."""
    _require_admin(current_user)
    user = UserRepository.get_by_id(db, user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="This user could not be found.")
    if user.role == "admin":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Administrator accounts cannot be labelled.")

    user.fraud_label = payload.label
    db.commit()
    MLService.invalidate()
    return _report_or_404(db, user_id)
