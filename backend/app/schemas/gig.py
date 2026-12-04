from pydantic import BaseModel


class GigOut(BaseModel):
    id: int
    title: str
    description: str | None = None
    category: str | None = None
    price: float
    revisions: int | None = None
    delivery: str | None = None
    image_path: str | None = None
    user_id: int

    model_config = {"from_attributes": True}


class GigCreate(BaseModel):
    title: str
    description: str | None = None
    category: str | None = None
    price: float
    revisions: int | None = None
    delivery: str | None = None
    user_id: int


class GigUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    category: str | None = None
    price: float | None = None
    revisions: int | None = None
    delivery: str | None = None
