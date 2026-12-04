from sqlalchemy.orm import Session

from app.models.review import Review


class ReviewRepository:
    @staticmethod
    def get_by_proposal(db: Session, proposal_id: int) -> Review | None:
        return db.query(Review).filter(Review.proposal_id == proposal_id).first()

    @staticmethod
    def get_by_freelancer(db: Session, freelancer_id: int) -> list[Review]:
        return (
            db.query(Review)
            .filter(Review.freelancer_id == freelancer_id)
            .order_by(Review.created_at.desc())
            .all()
        )

    @staticmethod
    def get_by_job(db: Session, job_id: int) -> list[Review]:
        return db.query(Review).filter(Review.job_id == job_id).all()

    @staticmethod
    def create(db: Session, **kwargs) -> Review:
        review = Review(**kwargs)
        db.add(review)
        db.commit()
        db.refresh(review)
        return review
