from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String, Text, func

from app.database.session import Base


class Proposal(Base):
    __tablename__ = "proposals"

    id = Column(Integer, primary_key=True, index=True)
    job_id = Column(Integer, ForeignKey("jobs.id", ondelete="CASCADE"), nullable=False)
    freelancer_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    cover_letter = Column(Text, nullable=False)
    delivery_days = Column(Integer, nullable=False)
    bid_amount = Column(Float, nullable=False)
    status = Column(String(20), nullable=False, default="pending")  # pending | accepted | rejected
    created_at = Column(DateTime(timezone=True), server_default=func.now())
