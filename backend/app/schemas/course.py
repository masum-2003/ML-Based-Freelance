from pydantic import BaseModel


class CourseOut(BaseModel):
    id: int
    title: str
    description: str | None = None
    category: str | None = None
    price: float
    instructor: str | None = None
    thumbnail: str | None = None

    model_config = {"from_attributes": True}


class CourseCreate(BaseModel):
    title: str
    description: str | None = None
    category: str | None = None
    price: float
    instructor: str | None = None
    thumbnail: str | None = None
