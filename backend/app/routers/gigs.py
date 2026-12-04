import os

from fastapi import APIRouter, Form, HTTPException, UploadFile, status

from app.core.cloudinary import upload_image
from app.core.config import settings
from app.core.dependencies import DbDep
from app.repositories.gig_repo import GigRepository
from app.schemas.gig import GigOut, GigUpdate

router = APIRouter(prefix="/gigs", tags=["gigs"])

ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp", "image/gif"}


@router.get("/", response_model=list[GigOut])
def list_gigs(db: DbDep) -> list[GigOut]:
    return [GigOut.model_validate(g) for g in GigRepository.get_all(db)]


@router.post("/", response_model=GigOut, status_code=201)
async def create_gig(
    title: str = Form(...),
    description: str = Form(None),
    category: str = Form(None),
    price: float = Form(0.0),
    revisions: int = Form(None),
    delivery: str = Form(None),
    user_id: int = Form(...),
    image: UploadFile = None,  # type: ignore[assignment]
    db: DbDep = None,  # type: ignore[assignment]
) -> GigOut:
    image_path: str | None = None

    if image and image.filename:
        if image.content_type not in ALLOWED_IMAGE_TYPES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Only JPEG, PNG, WebP, or GIF images are allowed",
            )
        image_path = await upload_image(image, "gigs")

    gig = GigRepository.create(
        db,
        title=title,
        description=description,
        category=category,
        price=price,
        revisions=revisions,
        delivery=delivery,
        user_id=user_id,
        image_path=image_path,
    )
    return GigOut.model_validate(gig)


@router.get("/image/{filename}")
def serve_gig_image(filename: str):
    """Legacy endpoint for locally-stored images. New uploads use Cloudinary URLs directly."""
    from fastapi.responses import FileResponse
    for subdir in ("gigs", "profile_pics"):
        path = os.path.join(settings.UPLOAD_DIR, subdir, filename)
        if os.path.isfile(path):
            return FileResponse(path)
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="The image you're looking for could not be found. It may have been removed.")


@router.get("/freelancer/{user_id}", response_model=list[GigOut])
def list_gigs_by_freelancer(user_id: int, db: DbDep) -> list[GigOut]:
    return [GigOut.model_validate(g) for g in GigRepository.get_by_user(db, user_id)]


@router.get("/{gig_id}", response_model=GigOut)
def get_gig(gig_id: int, db: DbDep) -> GigOut:
    gig = GigRepository.get_by_id(db, gig_id)
    if gig is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="This gig could not be found. It may have been removed.")
    return GigOut.model_validate(gig)


@router.put("/{gig_id}", response_model=GigOut)
def update_gig(gig_id: int, payload: GigUpdate, db: DbDep) -> GigOut:
    gig = GigRepository.get_by_id(db, gig_id)
    if gig is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="The gig you're trying to update could not be found.")
    updated = GigRepository.update(db, gig, payload.model_dump(exclude_none=True))
    return GigOut.model_validate(updated)


@router.delete("/{gig_id}", status_code=204)
def delete_gig(gig_id: int, db: DbDep) -> None:
    gig = GigRepository.get_by_id(db, gig_id)
    if gig is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="The gig you're trying to delete could not be found.")
    GigRepository.delete(db, gig)
