from datetime import datetime
from pydantic import BaseModel, EmailStr


class UserOut(BaseModel):
    id: int
    name: str
    email: str
    role: str
    phone_number: str | None = None
    bio: str | None = None
    skills: str | None = None
    tagline: str | None = None
    profile_pic: str | None = None
    is_verified: bool = False
    is_suspended: bool = False
    warning_count: int = 0
    created_at: datetime | None = None

    model_config = {"from_attributes": True}


class UserUpdate(BaseModel):
    name: str | None = None
    bio: str | None = None
    skills: str | None = None
    tagline: str | None = None


class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: str = "buyer"
    phone_number: str | None = None
