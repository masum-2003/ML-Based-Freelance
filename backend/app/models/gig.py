from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String, Text, func

from app.database.session import Base


class Gig(Base):
    __tablename__ = "gigs"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    category = Column(String(100), nullable=True)
    price = Column(Float, nullable=False, default=0.0)
    revisions = Column(Integer, nullable=True)
    delivery = Column(String(100), nullable=True)
    image_path = Column(String(500), nullable=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
