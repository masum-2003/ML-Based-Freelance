from app.routers.auth import router as auth_router
from app.routers.users import router as users_router
from app.routers.gigs import router as gigs_router
from app.routers.jobs import router as jobs_router
from app.routers.courses import courses_router, enrollments_router
from app.routers.freelancers import router as freelancers_router
from app.routers.contact import router as contact_router
from app.routers.proposals import router as proposals_router
from app.routers.wallet import router as wallet_router
from app.routers.messages import router as messages_router
from app.routers.reviews import router as reviews_router
from app.routers.recommendations import router as recommendations_router
from app.routers.fraud import router as fraud_router
from app.routers.skills import router as skills_router
from app.routers.user_reports import router as user_reports_router

__all__ = [
    "auth_router",
    "users_router",
    "gigs_router",
    "jobs_router",
    "courses_router",
    "enrollments_router",
    "freelancers_router",
    "contact_router",
    "proposals_router",
    "wallet_router",
    "messages_router",
    "reviews_router",
    "recommendations_router",
    "fraud_router",
    "skills_router",
    "user_reports_router",
]
