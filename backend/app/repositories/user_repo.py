from sqlalchemy.orm import Session

from app.models.user import User


class UserRepository:
    @staticmethod
    def get_by_id(db: Session, user_id: int) -> User | None:
        return db.query(User).filter(User.id == user_id).first()

    @staticmethod
    def get_by_email(db: Session, email: str) -> User | None:
        return db.query(User).filter(User.email == email).first()

    @staticmethod
    def get_all(db: Session) -> list[User]:
        return db.query(User).all()

    model = User

    @staticmethod
    def create(
        db: Session,
        name: str,
        email: str,
        hashed_password: str,
        role: str = "buyer",
        phone_number: str | None = None,
        verification_token: str | None = None,
    ) -> User:
        user = User(
            name=name,
            email=email,
            hashed_password=hashed_password,
            role=role,
            phone_number=phone_number,
            verification_token=verification_token,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        return user

    @staticmethod
    def update(db: Session, user: User, updates: dict) -> User:
        for key, value in updates.items():
            if value is not None:
                setattr(user, key, value)
        db.commit()
        db.refresh(user)
        return user

    @staticmethod
    def get_freelancers(db: Session) -> list[User]:
        return db.query(User).filter(User.role == "freelancer").all()
