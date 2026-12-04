from sqlalchemy import Column, DateTime, Float, Integer, String, Text, func

from app.database.session import Base


class Course(Base):
    __tablename__ = "courses"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    category = Column(String(100), nullable=True)
    price = Column(Float, nullable=False, default=0.0)
    instructor = Column(String(255), nullable=True)
    thumbnail = Column(String(500), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
