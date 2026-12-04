from fastapi import APIRouter, Query

from app.core.dependencies import CurrentUser, DbDep
from app.schemas.auth import (
    ForgotPasswordRequest,
    LoginRequest,
    MessageResponse,
    RegisterRequest,
    ResendVerificationRequest,
    ResetPasswordRequest,
    TokenResponse,
)
from app.schemas.user import UserOut
from app.services.auth_service import AuthService

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=MessageResponse, status_code=201)
def register(payload: RegisterRequest, db: DbDep) -> dict:
    return AuthService.register(
        db,
        name=payload.name,
        email=payload.email,
        password=payload.password,
        role=payload.role,
        phone_number=payload.phone_number,
    )


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: DbDep) -> TokenResponse:
    return AuthService.login(db, email=payload.email, password=payload.password)


@router.get("/me", response_model=UserOut)
def get_me(current_user: CurrentUser) -> UserOut:
    return UserOut.model_validate(current_user)


@router.get("/verify-email", response_model=MessageResponse)
def verify_email(db: DbDep, token: str = Query(...)) -> dict:
    return AuthService.verify_email(db, token)


@router.post("/resend-verification", response_model=MessageResponse)
def resend_verification(payload: ResendVerificationRequest, db: DbDep) -> dict:
    return AuthService.resend_verification(db, payload.email)


@router.post("/forgot-password", response_model=MessageResponse)
def forgot_password(payload: ForgotPasswordRequest, db: DbDep) -> dict:
    return AuthService.forgot_password(db, payload.email)


@router.post("/reset-password", response_model=MessageResponse)
def reset_password(payload: ResetPasswordRequest, db: DbDep) -> dict:
    return AuthService.reset_password(db, payload.token, payload.password)
