from datetime import datetime

from pydantic import BaseModel, Field


class ReviewCreate(BaseModel):
    proposal_id: int
    rating: int = Field(ge=1, le=5)
    comment: str | None = Field(default=None, max_length=2000)


class ReviewOut(BaseModel):
    id: int
    proposal_id: int
    job_id: int
    buyer_id: int
    freelancer_id: int
    rating: int
    comment: str | None = None
    created_at: datetime | None = None
    buyer_name: str | None = None
    job_title: str | None = None

    model_config = {"from_attributes": True}


class FreelancerReviewsOut(BaseModel):
    average_rating: float | None = None
    count: int
    reviews: list[ReviewOut]
