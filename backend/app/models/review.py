from sqlalchemy import Column, DateTime, ForeignKey, Integer, Text, UniqueConstraint, func

from app.database.session import Base


class Review(Base):
    """A buyer's rating of a freelancer for one accepted proposal."""

    __tablename__ = "reviews"
    __table_args__ = (
        UniqueConstraint("proposal_id", name="uq_review_proposal"),
    )

    id = Column(Integer, primary_key=True, index=True)
    proposal_id = Column(Integer, ForeignKey("proposals.id", ondelete="CASCADE"), nullable=False)
    job_id = Column(Integer, ForeignKey("jobs.id", ondelete="CASCADE"), nullable=False)
    buyer_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    freelancer_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    rating = Column(Integer, nullable=False)  # 1–5
    comment = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
