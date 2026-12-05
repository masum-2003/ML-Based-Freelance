import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import ValidationError
from sqlalchemy.exc import IntegrityError, OperationalError, ProgrammingError

from app.core.config import settings
from app.database.session import Base, engine
from app.database.sync_schema import sync_schema
from app.routers import (
    auth_router,
    contact_router,
    courses_router,
    enrollments_router,
    fraud_router,
    freelancers_router,
    gigs_router,
    jobs_router,
    messages_router,
    proposals_router,
    recommendations_router,
    reviews_router,
    skills_router,
    user_reports_router,
    users_router,
    wallet_router,
)

# Import all models so SQLAlchemy can discover them for table creation
import app.models  # noqa: F401

logger = logging.getLogger("creative_hut")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create tables that don't exist yet, then add any missing columns
    Base.metadata.create_all(bind=engine)
    sync_schema(engine, Base)
    yield


def _cors_headers(request: Request) -> dict[str, str]:
    """Return CORS headers so error responses aren't blocked by the browser."""
    origin = request.headers.get("origin", "")
    if origin in settings.ALLOWED_ORIGINS:
        return {
            "Access-Control-Allow-Origin": origin,
            "Access-Control-Allow-Credentials": "true",
        }
    return {}


def _friendly_validation_errors(exc: RequestValidationError) -> str:
    """Turn Pydantic / FastAPI validation errors into a readable sentence."""
    messages: list[str] = []
    for err in exc.errors():
        field = " → ".join(str(loc) for loc in err["loc"] if loc != "body")
        msg = err["msg"]
        if field:
            messages.append(f'"{field}": {msg}')
        else:
            messages.append(msg)
    if not messages:
        return "Some of the information you provided is invalid. Please check and try again."
    return "Please fix the following: " + "; ".join(messages) + "."


def create_app() -> FastAPI:
    application = FastAPI(
        title="CreativeHut API",
        description="Backend API for the CreativeHut freelancing platform",
        version="1.0.0",
        lifespan=lifespan,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.ALLOWED_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # ── Validation errors (invalid / missing fields) ──────────────────
    @application.exception_handler(RequestValidationError)
    async def validation_error_handler(
        request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        logger.warning("Validation error on %s %s: %s", request.method, request.url.path, exc.errors())
        return JSONResponse(
            status_code=422,
            content={"detail": _friendly_validation_errors(exc)},
            headers=_cors_headers(request),
        )

    @application.exception_handler(ValidationError)
    async def pydantic_validation_handler(
        request: Request, exc: ValidationError
    ) -> JSONResponse:
        logger.warning("Pydantic validation error: %s", exc.errors())
        return JSONResponse(
            status_code=422,
            content={
                "detail": "Some of the information you provided is invalid. "
                "Please double-check your input and try again."
            },
            headers=_cors_headers(request),
        )

    # ── Database: schema mismatch ─────────────────────────────────────
    @application.exception_handler(ProgrammingError)
    async def db_programming_error_handler(
        request: Request, exc: ProgrammingError
    ) -> JSONResponse:
        logger.error("Database schema error: %s", exc)
        return JSONResponse(
            status_code=500,
            content={
                "detail": "We encountered a database configuration issue. "
                "Please contact support or try again after a server restart."
            },
            headers=_cors_headers(request),
        )

    # ── Database: constraint violations (duplicate entries, etc.) ─────
    @application.exception_handler(IntegrityError)
    async def db_integrity_error_handler(
        request: Request, exc: IntegrityError
    ) -> JSONResponse:
        logger.error("Database integrity error: %s", exc)
        detail = (
            "This record conflicts with existing data. "
            "You may already have an account, or a duplicate entry was detected."
        )
        orig = str(getattr(exc, "orig", ""))
        if "unique" in orig.lower() or "duplicate" in orig.lower():
            detail = "A record with this information already exists. Please use different details."
        return JSONResponse(
            status_code=409,
            content={"detail": detail},
            headers=_cors_headers(request),
        )

    # ── Database: connection / availability issues ────────────────────
    @application.exception_handler(OperationalError)
    async def db_operational_error_handler(
        request: Request, exc: OperationalError
    ) -> JSONResponse:
        logger.error("Database connection error: %s", exc)
        return JSONResponse(
            status_code=503,
            content={
                "detail": "We are having trouble reaching our database right now. "
                "Please try again in a few moments."
            },
            headers=_cors_headers(request),
        )

    # ── Catch-all for anything unexpected ─────────────────────────────
    @application.exception_handler(Exception)
    async def unhandled_exception_handler(
        request: Request, exc: Exception
    ) -> JSONResponse:
        logger.error(
            "Unhandled %s on %s %s: %s",
            type(exc).__name__,
            request.method,
            request.url.path,
            exc,
        )
        return JSONResponse(
            status_code=500,
            content={
                "detail": "Something unexpected went wrong on our end. "
                "Please try again or contact support if the problem continues."
            },
            headers=_cors_headers(request),
        )

    application.include_router(auth_router)
    application.include_router(users_router)
    application.include_router(gigs_router)
    application.include_router(jobs_router)
    application.include_router(courses_router)
    application.include_router(enrollments_router)
    application.include_router(freelancers_router)
    application.include_router(contact_router)
    application.include_router(proposals_router)
    application.include_router(wallet_router)
    application.include_router(messages_router)
    application.include_router(reviews_router)
    application.include_router(recommendations_router)
    application.include_router(fraud_router)
    application.include_router(skills_router)
    application.include_router(user_reports_router)

    return application


app = create_app()
