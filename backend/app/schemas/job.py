from pydantic import BaseModel


class JobOut(BaseModel):
    id: int
    title: str
    description: str | None = None
    category: str | None = None
    budget_type: str | None = None
    budget_min: float | None = None
    budget_max: float | None = None
    deadline: str | None = None
    skills: str | None = None
    buyer_id: int

    model_config = {"from_attributes": True}


class JobCreate(BaseModel):
    title: str
    description: str | None = None
    category: str | None = None
    budget_type: str | None = None
    budget_min: float | None = None
    budget_max: float | None = None
    deadline: str | None = None
    skills: str | None = None
    buyer_id: int


class JobUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    category: str | None = None
    budget_type: str | None = None
    budget_min: float | None = None
    budget_max: float | None = None
    deadline: str | None = None
    skills: str | None = None
