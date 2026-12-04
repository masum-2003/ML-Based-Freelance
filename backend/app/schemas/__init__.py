from app.schemas.auth import LoginRequest, RegisterRequest, TokenResponse
from app.schemas.user import UserCreate, UserOut, UserUpdate
from app.schemas.gig import GigCreate, GigOut, GigUpdate
from app.schemas.job import JobCreate, JobOut, JobUpdate
from app.schemas.course import CourseCreate, CourseOut
from app.schemas.enrollment import EnrollmentCreate, EnrollmentOut
from app.schemas.wallet import DepositRequest, WalletOut, WalletTransactionOut, WithdrawRequest
from app.schemas.proposal import ProposalCreate, ProposalOut

__all__ = [
    "LoginRequest",
    "RegisterRequest",
    "TokenResponse",
    "UserCreate",
    "UserOut",
    "UserUpdate",
    "GigCreate",
    "GigOut",
    "GigUpdate",
    "JobCreate",
    "JobOut",
    "JobUpdate",
    "CourseCreate",
    "CourseOut",
    "EnrollmentCreate",
    "EnrollmentOut",
    "DepositRequest",
    "WalletOut",
    "WalletTransactionOut",
    "WithdrawRequest",
    "ProposalCreate",
    "ProposalOut",
]
