import os
import uuid

import cloudinary
import cloudinary.uploader
from fastapi import UploadFile

from app.core.config import settings

cloudinary.config(
    cloud_name=settings.CLOUDINARY_CLOUD_NAME,
    api_key=settings.CLOUDINARY_API_KEY,
    api_secret=settings.CLOUDINARY_API_SECRET,
    secure=True,
)

LOCAL_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".gif"}


def cloudinary_configured() -> bool:
    return bool(settings.CLOUDINARY_CLOUD_NAME and settings.CLOUDINARY_API_KEY and settings.CLOUDINARY_API_SECRET)


def _save_locally(contents: bytes, filename: str | None, folder: str) -> str:
    """Fallback when Cloudinary isn't configured: store under UPLOAD_DIR (served by /gigs/image/)."""
    ext = os.path.splitext(filename or "")[1].lower()
    name = f"{uuid.uuid4().hex}{ext if ext in LOCAL_IMAGE_EXTENSIONS else '.png'}"
    directory = os.path.join(settings.UPLOAD_DIR, folder)
    os.makedirs(directory, exist_ok=True)
    with open(os.path.join(directory, name), "wb") as f:
        f.write(contents)
    return f"{settings.UPLOAD_DIR}/{folder}/{name}"


async def upload_image(file: UploadFile, folder: str) -> str:
    """Upload an image to Cloudinary and return its secure URL (or a local path if Cloudinary isn't set up)."""
    contents = await file.read()
    if not cloudinary_configured():
        return _save_locally(contents, file.filename, folder)
    result = cloudinary.uploader.upload(
        contents,
        folder=f"creative_hut/{folder}",
        resource_type="image",
    )
    return result["secure_url"]
