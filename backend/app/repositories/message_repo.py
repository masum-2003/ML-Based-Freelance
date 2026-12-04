from sqlalchemy import and_, or_
from sqlalchemy.orm import Session

from app.models.message import Message


class MessageRepository:
    @staticmethod
    def create(db: Session, sender_id: int, receiver_id: int, content: str) -> Message:
        msg = Message(sender_id=sender_id, receiver_id=receiver_id, content=content)
        db.add(msg)
        db.commit()
        db.refresh(msg)
        return msg

    @staticmethod
    def get_conversation(db: Session, user_a: int, user_b: int) -> list[Message]:
        return (
            db.query(Message)
            .filter(
                or_(
                    and_(Message.sender_id == user_a, Message.receiver_id == user_b),
                    and_(Message.sender_id == user_b, Message.receiver_id == user_a),
                )
            )
            .order_by(Message.created_at.asc())
            .all()
        )

    @staticmethod
    def get_conversations_for_user(db: Session, user_id: int) -> list[Message]:
        """Return the latest message from each conversation the user is part of."""
        from sqlalchemy import case, func

        # Compute a canonical pair id so both directions group together
        smaller = case(
            (Message.sender_id < Message.receiver_id, Message.sender_id),
            else_=Message.receiver_id,
        )
        larger = case(
            (Message.sender_id < Message.receiver_id, Message.receiver_id),
            else_=Message.sender_id,
        )

        subq = (
            db.query(func.max(Message.id).label("max_id"))
            .filter(or_(Message.sender_id == user_id, Message.receiver_id == user_id))
            .group_by(smaller, larger)
            .subquery()
        )

        return (
            db.query(Message)
            .join(subq, Message.id == subq.c.max_id)
            .order_by(Message.created_at.desc())
            .all()
        )

    @staticmethod
    def count_unread(db: Session, receiver_id: int, sender_id: int) -> int:
        return (
            db.query(Message)
            .filter(
                Message.receiver_id == receiver_id,
                Message.sender_id == sender_id,
                Message.is_read == False,
            )
            .count()
        )

    @staticmethod
    def mark_read(db: Session, receiver_id: int, sender_id: int) -> None:
        db.query(Message).filter(
            Message.receiver_id == receiver_id,
            Message.sender_id == sender_id,
            Message.is_read == False,
        ).update({"is_read": True})
        db.commit()
