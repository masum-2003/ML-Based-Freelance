from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel

from app.core.dependencies import CurrentUser, DbDep
from app.data.skill_quizzes import SKILL_QUIZZES
from app.models.skill_attempt import SkillAttempt
from app.models.user import User
from app.services import skill_service
from app.services.ml_service import MLService

router = APIRouter(prefix="/skills", tags=["skills"])


class QuizSubmission(BaseModel):
    # question id -> the option text the freelancer chose
    answers: dict[int, str]
    level: str = "Beginner"


def _check_can_take(db, user: User, skill: str) -> str:
    """Validate that this freelancer may take the test now; return the canonical skill name."""
    if user.role != "freelancer":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only freelancer accounts can take skill tests.")
    name = skill_service.find_quiz_skill(skill)
    if name is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"There is no test for \"{skill}\" yet.")
    if name.lower() in skill_service.skill_names(user.skills):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=f"\"{name}\" is already in your skills.")
    wait = skill_service.retry_after_seconds(db, user.id, name)
    if wait > 0:
        minutes = (wait + 59) // 60
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"You did not pass the {name} test last time. You can try again in {minutes} minute{'s' if minutes != 1 else ''}.",
        )
    return name


@router.get("/quizzes")
def list_quizzes() -> list[dict]:
    """Skills that have a test, with their number of questions."""
    return [{"skill": name, "questions": len(qs)} for name, qs in SKILL_QUIZZES.items()]


@router.get("/verified")
def list_verified_skills(current_user: CurrentUser, db: DbDep) -> list[str]:
    """Skills the signed-in freelancer has passed a test for."""
    return skill_service.verified_skills(db, current_user.id)


@router.get("/quizzes/{skill}")
def start_quiz(skill: str, current_user: CurrentUser, db: DbDep) -> dict:
    name = _check_can_take(db, current_user, skill)
    questions = skill_service.build_quiz(name)
    return {"skill": name, "pass_mark": skill_service.PASS_MARK, "total": len(questions), "questions": questions}


@router.post("/quizzes/{skill}/submit")
def submit_quiz(skill: str, payload: QuizSubmission, current_user: CurrentUser, db: DbDep) -> dict:
    name = _check_can_take(db, current_user, skill)
    level = payload.level if payload.level in skill_service.LEVELS else "Beginner"
    total = len(SKILL_QUIZZES[name])
    score = skill_service.grade(name, payload.answers)
    passed = score >= skill_service.PASS_MARK

    db.add(SkillAttempt(user_id=current_user.id, skill=name, score=score, total=total, passed=passed))
    if passed:
        existing = (current_user.skills or "").strip().strip(",")
        current_user.skills = f"{existing},{name}:{level}" if existing else f"{name}:{level}"
    db.commit()
    db.refresh(current_user)
    if passed:
        MLService.invalidate()

    return {
        "skill": name,
        "passed": passed,
        "score": score,
        "total": total,
        "pass_mark": skill_service.PASS_MARK,
        "retry_after_minutes": 0 if passed else skill_service.RETRY_COOLDOWN_MINUTES,
        "skills": current_user.skills,
    }
