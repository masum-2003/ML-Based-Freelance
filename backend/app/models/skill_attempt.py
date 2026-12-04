from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String, func

from app.database.session import Base


class SkillAttempt(Base):
    """One attempt by a freelancer at a skill test (MCQ quiz)."""

    __tablename__ = "skill_attempts"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    skill = Column(String(100), nullable=False)
    score = Column(Integer, nullable=False)
    total = Column(Integer, nullable=False)
    passed = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
