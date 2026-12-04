"""Helpers for freelancer skills and the skill tests that verify them."""

import random
from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.data.skill_quizzes import SKILL_QUIZZES
from app.models.skill_attempt import SkillAttempt

# How many of the 10 answers must be correct to pass a skill test.
PASS_MARK = 8
# After a failed test, the freelancer must wait this long before retrying that skill.
RETRY_COOLDOWN_MINUTES = 5
LEVELS = ("Beginner", "Intermediate", "Advanced")


def split_skills(raw: str | None) -> list[tuple[str, str | None]]:
    """Parse a stored skills string ("React:Advanced, Figma") into (name, level) pairs."""
    pairs: list[tuple[str, str | None]] = []
    for part in (raw or "").split(","):
        part = part.strip()
        if not part:
            continue
        name, _, level = part.partition(":")
        pairs.append((name.strip(), level.strip() or None))
    return pairs


def skill_names(raw: str | None) -> set[str]:
    """Lower-cased skill names in a stored skills string, without levels."""
    return {name.lower() for name, _ in split_skills(raw) if name}


def find_quiz_skill(skill: str) -> str | None:
    """The question bank's spelling of a skill name, matched case-insensitively."""
    wanted = skill.strip().lower()
    return next((name for name in SKILL_QUIZZES if name.lower() == wanted), None)


def build_quiz(skill: str) -> list[dict]:
    """Questions for a skill in random order with shuffled options, without the answers."""
    questions = []
    for qid, (question, correct, wrong) in enumerate(SKILL_QUIZZES[skill]):
        options = [correct, *wrong]
        random.shuffle(options)
        questions.append({"id": qid, "question": question, "options": options})
    random.shuffle(questions)
    return questions


def grade(skill: str, answers: dict[int, str]) -> int:
    """Number of questions answered correctly."""
    return sum(1 for qid, (_, correct, _) in enumerate(SKILL_QUIZZES[skill]) if answers.get(qid) == correct)


def retry_after_seconds(db: Session, user_id: int, skill: str) -> int:
    """Seconds until the freelancer may retake a skill test (0 if allowed now)."""
    last = (
        db.query(SkillAttempt)
        .filter(SkillAttempt.user_id == user_id, SkillAttempt.skill == skill)
        .order_by(SkillAttempt.created_at.desc())
        .first()
    )
    if last is None or last.passed or last.created_at is None:
        return 0
    created = last.created_at if last.created_at.tzinfo else last.created_at.replace(tzinfo=timezone.utc)
    remaining = created + timedelta(minutes=RETRY_COOLDOWN_MINUTES) - datetime.now(timezone.utc)
    return max(0, int(remaining.total_seconds()))


def verified_skills(db: Session, user_id: int) -> list[str]:
    """Skills the freelancer has passed a test for."""
    rows = (
        db.query(SkillAttempt.skill)
        .filter(SkillAttempt.user_id == user_id, SkillAttempt.passed.is_(True))
        .distinct()
        .all()
    )
    return [row[0] for row in rows]
