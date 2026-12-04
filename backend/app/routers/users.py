import uuid

from fastapi import APIRouter, Form, HTTPException, UploadFile, status

from app.core.cloudinary import upload_image
from app.core.dependencies import DbDep
from app.repositories.user_repo import UserRepository
from app.schemas.user import UserOut, UserUpdate
from app.services import skill_service
from app.services.user_service import UserService

router = APIRouter(prefix="/users", tags=["users"])

ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp", "image/gif"}


@router.get("/", response_model=list[UserOut])
def list_users(db: DbDep) -> list[UserOut]:
    return [UserOut.model_validate(u) for u in UserRepository.get_all(db)]


@router.post("/", response_model=UserOut, status_code=201)
def create_user(
    name: str = Form(...),
    email: str = Form(...),
    role: str = Form("buyer"),
    db: DbDep = None,  # type: ignore[assignment]
) -> UserOut:
    """Legacy form-data user creation (no password — used during migration)."""
    existing = UserRepository.get_by_email(db, email)
    if existing:
        return UserOut.model_validate(existing)

    from app.core.security import hash_password

    placeholder_hash = hash_password(uuid.uuid4().hex)
    user = UserRepository.create(
        db, name=name, email=email, hashed_password=placeholder_hash, role=role
    )
    return UserOut.model_validate(user)


@router.get("/by-email/{email}", response_model=UserOut)
def get_user_by_email(email: str, db: DbDep) -> UserOut:
    user = UserRepository.get_by_email(db, email)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No user was found with this email address.")
    return UserOut.model_validate(user)


@router.get("/{user_id}", response_model=UserOut)
def get_user(user_id: int, db: DbDep) -> UserOut:
    user = UserService.get_user_or_404(db, user_id)
    return UserOut.model_validate(user)


@router.put("/{user_id}", response_model=UserOut)
def update_user(user_id: int, payload: UserUpdate, db: DbDep) -> UserOut:
    user = UserService.get_user_or_404(db, user_id)
    if user.role == "freelancer" and payload.skills is not None:
        # Freelancers can keep, re-level or remove skills here, but a new skill
        # is only added by passing its test (POST /skills/quizzes/{skill}/submit).
        new_skills = skill_service.skill_names(payload.skills) - skill_service.skill_names(user.skills)
        if new_skills:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="To add a new skill, pass its skill test from the My Skills page.",
            )
    updated = UserRepository.update(db, user, payload.model_dump(exclude_none=True))
    return UserOut.model_validate(updated)


@router.post("/{user_id}/upload-pic", response_model=UserOut)
async def upload_profile_pic(user_id: int, image: UploadFile, db: DbDep) -> UserOut:
    if image.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only JPEG, PNG, WebP, or GIF images are allowed",
        )

    user = UserService.get_user_or_404(db, user_id)

    image_url = await upload_image(image, "profile_pics")

    updated = UserRepository.update(db, user, {"profile_pic": image_url})
    return UserOut.model_validate(updated)
