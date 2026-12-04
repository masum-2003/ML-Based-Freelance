from sqlalchemy.orm import Session

from app.models.job import Job


class JobRepository:
    @staticmethod
    def get_all(db: Session) -> list[Job]:
        return db.query(Job).all()

    @staticmethod
    def get_by_id(db: Session, job_id: int) -> Job | None:
        return db.query(Job).filter(Job.id == job_id).first()

    @staticmethod
    def get_by_buyer(db: Session, buyer_id: int) -> list[Job]:
        return db.query(Job).filter(Job.buyer_id == buyer_id).all()

    @staticmethod
    def create(db: Session, **kwargs) -> Job:
        job = Job(**kwargs)
        db.add(job)
        db.commit()
        db.refresh(job)
        return job

    @staticmethod
    def update(db: Session, job: Job, updates: dict) -> Job:
        for key, value in updates.items():
            if value is not None:
                setattr(job, key, value)
        db.commit()
        db.refresh(job)
        return job

    @staticmethod
    def delete(db: Session, job: Job) -> None:
        db.delete(job)
        db.commit()
