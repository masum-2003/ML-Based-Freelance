from datetime import datetime

from pydantic import BaseModel


class WalletOut(BaseModel):
    id: int
    user_id: int
    balance: float

    model_config = {"from_attributes": True}


class WalletTransactionOut(BaseModel):
    id: int
    wallet_id: int
    amount: float
    transaction_type: str
    description: str | None = None
    reference_id: str | None = None
    created_at: datetime | None = None

    model_config = {"from_attributes": True}


class DepositRequest(BaseModel):
    amount: float


class WithdrawRequest(BaseModel):
    amount: float
    method: str  # bKash | Nagad | Bank Transfer
