from sqlalchemy import Boolean, Column, DateTime, Integer, String, Text, false, func

from app.database.session import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    role = Column(String(50), nullable=False, default="buyer")  # buyer | freelancer | admin
    phone_number = Column(String(20), nullable=True)
    bio = Column(Text, nullable=True)
    skills = Column(String(500), nullable=True)
    tagline = Column(String(255), nullable=True)
    profile_pic = Column(String(500), nullable=True)
    is_verified = Column(Boolean, nullable=False, server_default="false")
    # Admin-confirmed fraud verdict ("fraud" | "legit"); used as training labels
    fraud_label = Column(String(20), nullable=True)
    # Moderation outcome of user reports
    is_suspended = Column(Boolean, nullable=False, default=False, server_default=false())
    warning_count = Column(Integer, nullable=False, default=0, server_default="0")
    verification_token = Column(String(255), nullable=True)
    reset_token = Column(String(255), nullable=True)
    reset_token_expires = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
