from sqlalchemy.orm import Session

from app.models.proposal import Proposal


class ProposalRepository:
    @staticmethod
    def get_all(db: Session) -> list[Proposal]:
        return db.query(Proposal).all()

    @staticmethod
    def get_by_id(db: Session, proposal_id: int) -> Proposal | None:
        return db.query(Proposal).filter(Proposal.id == proposal_id).first()

    @staticmethod
    def get_by_job(db: Session, job_id: int) -> list[Proposal]:
        return db.query(Proposal).filter(Proposal.job_id == job_id).order_by(Proposal.created_at.desc()).all()

    @staticmethod
    def get_by_freelancer(db: Session, freelancer_id: int) -> list[Proposal]:
        return db.query(Proposal).filter(Proposal.freelancer_id == freelancer_id).order_by(Proposal.created_at.desc()).all()

    @staticmethod
    def get_by_job_and_freelancer(db: Session, job_id: int, freelancer_id: int) -> Proposal | None:
        return (
            db.query(Proposal)
            .filter(Proposal.job_id == job_id, Proposal.freelancer_id == freelancer_id)
            .first()
        )

    @staticmethod
    def create(db: Session, **kwargs) -> Proposal:
        proposal = Proposal(**kwargs)
        db.add(proposal)
        db.commit()
        db.refresh(proposal)
        return proposal

    @staticmethod
    def update_status(db: Session, proposal: Proposal, status: str) -> Proposal:
        proposal.status = status
        db.commit()
        db.refresh(proposal)
        return proposal
