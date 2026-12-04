from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String, func

from app.database.session import Base


class Wallet(Base):
    __tablename__ = "wallets"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    balance = Column(Float, nullable=False, default=0.0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class WalletTransaction(Base):
    __tablename__ = "wallet_transactions"

    id = Column(Integer, primary_key=True, index=True)
    wallet_id = Column(Integer, ForeignKey("wallets.id", ondelete="CASCADE"), nullable=False)
    amount = Column(Float, nullable=False)
    transaction_type = Column(String(20), nullable=False)  # deposit | withdrawal | payment | earning
    description = Column(String(500), nullable=True)
    reference_id = Column(String(100), nullable=True)  # SSLCommerz tran_id or proposal id
    created_at = Column(DateTime(timezone=True), server_default=func.now())
