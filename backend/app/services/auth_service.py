import secrets
from datetime import datetime, timedelta, timezone

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.core.security import create_access_token, hash_password, verify_password
from app.repositories.user_repo import UserRepository
from app.repositories.wallet_repo import WalletRepository
from app.schemas.auth import TokenResponse
from app.schemas.user import UserOut
from app.services.email_service import send_password_reset_email, send_verification_email


class AuthService:
    @staticmethod
    def register(
        db: Session,
        name: str,
        email: str,
        password: str,
        role: str = "buyer",
        phone_number: str | None = None,
    ) -> dict:
        existing = UserRepository.get_by_email(db, email)
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email already exists. Please sign in instead, or use a different email address.",
            )

        hashed = hash_password(password)
        verification_token = secrets.token_urlsafe(32)
        user = UserRepository.create(
            db,
            name=name,
            email=email,
            hashed_password=hashed,
            role=role,
            phone_number=phone_number,
            verification_token=verification_token,
        )

        # Create a wallet for the new user
        WalletRepository.create(db, user.id)

        # Send verification email (non-blocking — logs warning if SMTP not configured)
        send_verification_email(user.email, user.name, verification_token)

        return {"message": "Account created. Please check your email to verify your account."}

    @staticmethod
    def login(db: Session, email: str, password: str) -> TokenResponse:
        user = UserRepository.get_by_email(db, email)
        if user is None or not verify_password(password, user.hashed_password):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="The email or password you entered is incorrect. Please double-check and try again.",
            )

        if getattr(user, "is_suspended", False):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="This account has been suspended after a review of user reports. Please contact support.",
            )

        if not user.is_verified:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Please verify your email before signing in. Check your inbox for the verification link.",
            )

        token = create_access_token(
            {"sub": str(user.id), "email": user.email, "role": user.role}
        )
        return TokenResponse(access_token=token, user=UserOut.model_validate(user))

    @staticmethod
    def verify_email(db: Session, token: str) -> dict:
        user = db.query(UserRepository.model).filter_by(verification_token=token).first()
        if user is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid or expired verification link.",
            )
        user.is_verified = True
        user.verification_token = None
        db.commit()
        return {"message": "Email verified successfully. You can now sign in."}

    @staticmethod
    def resend_verification(db: Session, email: str) -> dict:
        user = UserRepository.get_by_email(db, email)
        if user is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="No account found with this email address.",
            )
        if user.is_verified:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="This email is already verified.",
            )
        token = secrets.token_urlsafe(32)
        user.verification_token = token
        db.commit()
        send_verification_email(user.email, user.name, token)
        return {"message": "Verification email sent. Please check your inbox."}

    @staticmethod
    def forgot_password(db: Session, email: str) -> dict:
        user = UserRepository.get_by_email(db, email)
        if user is None:
            # Don't reveal whether the email exists
            return {"message": "If an account with this email exists, a password reset link has been sent."}
        token = secrets.token_urlsafe(32)
        user.reset_token = token
        user.reset_token_expires = datetime.now(timezone.utc) + timedelta(minutes=30)
        db.commit()
        send_password_reset_email(user.email, user.name, token)
        return {"message": "If an account with this email exists, a password reset link has been sent."}

    @staticmethod
    def reset_password(db: Session, token: str, new_password: str) -> dict:
        user = db.query(UserRepository.model).filter_by(reset_token=token).first()
        if user is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid or expired reset link.",
            )
        if user.reset_token_expires and user.reset_token_expires < datetime.now(timezone.utc):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="This reset link has expired. Please request a new one.",
            )
        user.hashed_password = hash_password(new_password)
        user.reset_token = None
        user.reset_token_expires = None
        db.commit()
        return {"message": "Password reset successfully. You can now sign in with your new password."}
