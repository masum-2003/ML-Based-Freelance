from pydantic import BaseModel, EmailStr, field_validator, model_validator

from app.schemas.user import UserOut


class RegisterRequest(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: str = "buyer"
    phone_number: str | None = None

    @field_validator("role")
    @classmethod
    def validate_role(cls, v: str) -> str:
        if v not in ("buyer", "freelancer", "admin"):
            raise ValueError("role must be buyer, freelancer, or admin")
        return v

    @field_validator("password")
    @classmethod
    def validate_password(cls, v: str) -> str:
        if len(v) < 6:
            raise ValueError("password must be at least 6 characters")
        return v

    @model_validator(mode="after")
    def validate_freelancer_phone(self) -> "RegisterRequest":
        if self.role == "freelancer" and not self.phone_number:
            raise ValueError("Phone number is required for freelancer accounts")
        return self


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    password: str

    @field_validator("password")
    @classmethod
    def validate_password(cls, v: str) -> str:
        if len(v) < 6:
            raise ValueError("password must be at least 6 characters")
        return v


class ResendVerificationRequest(BaseModel):
    email: EmailStr


class MessageResponse(BaseModel):
    message: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut
