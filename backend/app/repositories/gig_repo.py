from sqlalchemy.orm import Session

from app.models.gig import Gig


class GigRepository:
    @staticmethod
    def get_all(db: Session) -> list[Gig]:
        return db.query(Gig).all()

    @staticmethod
    def get_by_id(db: Session, gig_id: int) -> Gig | None:
        return db.query(Gig).filter(Gig.id == gig_id).first()

    @staticmethod
    def get_by_user(db: Session, user_id: int) -> list[Gig]:
        return db.query(Gig).filter(Gig.user_id == user_id).all()

    @staticmethod
    def create(db: Session, **kwargs) -> Gig:
        gig = Gig(**kwargs)
        db.add(gig)
        db.commit()
        db.refresh(gig)
        return gig

    @staticmethod
    def update(db: Session, gig: Gig, updates: dict) -> Gig:
        for key, value in updates.items():
            if value is not None:
                setattr(gig, key, value)
        db.commit()
        db.refresh(gig)
        return gig

    @staticmethod
    def delete(db: Session, gig: Gig) -> None:
        db.delete(gig)
        db.commit()
