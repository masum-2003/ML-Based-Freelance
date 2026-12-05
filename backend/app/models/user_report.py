from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String, Text, func

from app.database.session import Base


class UserReport(Base):
    """A complaint one user files against another, reviewed by an admin."""

    __tablename__ = "user_reports"

    id = Column(Integer, primary_key=True, index=True)
    reporter_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    reported_user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    job_id = Column(Integer, ForeignKey("jobs.id", ondelete="SET NULL"), nullable=True)
    # What the reporter selected: payment_scam | fake_account | fake_job | harassment | other
    category = Column(String(30), nullable=False)
    description = Column(Text, nullable=False)
    evidence = Column(Text, nullable=True)  # links or extra text supplied by the reporter

    status = Column(String(20), nullable=False, default="open")  # open | investigating | resolved
    admin_action = Column(String(20), nullable=True)  # dismiss | warn | suspend
    admin_note = Column(Text, nullable=True)
    # Admin-verified outcome; this (not the number of complaints) is the training label
    confirmed = Column(Boolean, nullable=True)
    # Category the admin settled on; used as a training label for the report classifier
    final_category = Column(String(30), nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    resolved_at = Column(DateTime(timezone=True), nullable=True)
