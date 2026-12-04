from pydantic import BaseModel


class EnrollmentOut(BaseModel):
    id: int
    user_id: int
    course_id: int

    model_config = {"from_attributes": True}


class EnrollmentCreate(BaseModel):
    user_id: int
    course_id: int
