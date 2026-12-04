from fastapi import APIRouter

from app.core.dependencies import DbDep
from app.services.user_service import UserService

router = APIRouter(prefix="/top-freelancers", tags=["freelancers"])


@router.get("/")
def get_top_freelancers(db: DbDep) -> list[dict]:
    return UserService.get_top_freelancers(db)
