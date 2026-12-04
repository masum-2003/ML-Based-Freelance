from pydantic import BaseModel


class ProposalOut(BaseModel):
    id: int
    job_id: int
    freelancer_id: int
    cover_letter: str
    delivery_days: int
    bid_amount: float
    status: str
    freelancer_name: str | None = None

    model_config = {"from_attributes": True}


class ProposalCreate(BaseModel):
    job_id: int
    cover_letter: str
    delivery_days: int
    bid_amount: float
