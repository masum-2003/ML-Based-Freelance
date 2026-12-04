from fastapi import APIRouter, HTTPException, status

from app.core.dependencies import CurrentUser, DbDep
from app.repositories.message_repo import MessageRepository
from app.repositories.user_repo import UserRepository
from app.schemas.message import ConversationOut, MessageCreate, MessageOut

router = APIRouter(prefix="/messages", tags=["messages"])


@router.post("/", response_model=MessageOut, status_code=201)
def send_message(payload: MessageCreate, current_user: CurrentUser, db: DbDep) -> MessageOut:
    if payload.receiver_id == current_user.id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="You cannot send a message to yourself.")

    receiver = UserRepository.get_by_id(db, payload.receiver_id)
    if receiver is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="The recipient does not exist.")

    msg = MessageRepository.create(db, current_user.id, payload.receiver_id, payload.content)
    out = MessageOut.model_validate(msg)
    out.sender_name = current_user.name
    out.receiver_name = receiver.name
    return out


@router.get("/conversations", response_model=list[ConversationOut])
def list_conversations(current_user: CurrentUser, db: DbDep) -> list[ConversationOut]:
    latest_msgs = MessageRepository.get_conversations_for_user(db, current_user.id)
    result: list[ConversationOut] = []

    for msg in latest_msgs:
        other_id = msg.receiver_id if msg.sender_id == current_user.id else msg.sender_id
        other_user = UserRepository.get_by_id(db, other_id)
        unread = MessageRepository.count_unread(db, current_user.id, other_id)

        result.append(
            ConversationOut(
                user_id=other_id,
                user_name=other_user.name if other_user else f"User #{other_id}",
                last_message=msg.content[:100],
                last_message_at=msg.created_at,
                unread_count=unread,
            )
        )
    return result


@router.get("/conversation/{user_id}", response_model=list[MessageOut])
def get_conversation(user_id: int, current_user: CurrentUser, db: DbDep) -> list[MessageOut]:
    # Mark messages from the other user as read
    MessageRepository.mark_read(db, current_user.id, user_id)

    messages = MessageRepository.get_conversation(db, current_user.id, user_id)
    result: list[MessageOut] = []
    # Cache user names
    names: dict[int, str] = {}
    for msg in messages:
        for uid in (msg.sender_id, msg.receiver_id):
            if uid not in names:
                u = UserRepository.get_by_id(db, uid)
                names[uid] = u.name if u else f"User #{uid}"
        out = MessageOut.model_validate(msg)
        out.sender_name = names[msg.sender_id]
        out.receiver_name = names[msg.receiver_id]
        result.append(out)
    return result
