from fastapi import APIRouter
from pydantic import BaseModel, EmailStr

router = APIRouter(prefix="/contact", tags=["contact"])


class ContactRequest(BaseModel):
    name: str
    email: EmailStr
    message: str


@router.post("", status_code=200)
def submit_contact(payload: ContactRequest) -> dict:
    # In production, send an email or store the message in a DB
    return {"message": "Thank you! We'll get back to you soon."}
