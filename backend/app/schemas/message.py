from datetime import datetime

from pydantic import BaseModel


class MessageCreate(BaseModel):
    receiver_id: int
    content: str


class MessageOut(BaseModel):
    id: int
    sender_id: int
    receiver_id: int
    content: str
    is_read: bool
    created_at: datetime | None = None
    sender_name: str | None = None
    receiver_name: str | None = None

    model_config = {"from_attributes": True}


class ConversationOut(BaseModel):
    user_id: int
    user_name: str
    last_message: str
    last_message_at: datetime | None = None
    unread_count: int = 0
