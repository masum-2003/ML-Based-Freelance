from fastapi import APIRouter, HTTPException, status

from app.core.dependencies import CurrentUser, DbDep
from app.repositories.job_repo import JobRepository
from app.repositories.proposal_repo import ProposalRepository
from app.repositories.review_repo import ReviewRepository
from app.repositories.user_repo import UserRepository
from app.schemas.review import FreelancerReviewsOut, ReviewCreate, ReviewOut
from app.services.ml_service import MLService

router = APIRouter(prefix="/reviews", tags=["reviews"])


def _enrich(review, db) -> ReviewOut:
    out = ReviewOut.model_validate(review)
    buyer = UserRepository.get_by_id(db, review.buyer_id)
    job = JobRepository.get_by_id(db, review.job_id)
    out.buyer_name = buyer.name if buyer else None
    out.job_title = job.title if job else None
    return out


@router.post("/", response_model=ReviewOut, status_code=201)
def create_review(payload: ReviewCreate, current_user: CurrentUser, db: DbDep) -> ReviewOut:
    proposal = ProposalRepository.get_by_id(db, payload.proposal_id)
    if proposal is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="This proposal could not be found.")

    job = JobRepository.get_by_id(db, proposal.job_id)
    if job is None or job.buyer_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can only review freelancers you hired for your own jobs.")
    if proposal.status != "accepted":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="You can only review a freelancer after accepting their proposal.")
    if ReviewRepository.get_by_proposal(db, proposal.id):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="You have already reviewed this freelancer for this job.")

    review = ReviewRepository.create(
        db,
        proposal_id=proposal.id,
        job_id=job.id,
        buyer_id=current_user.id,
        freelancer_id=proposal.freelancer_id,
        rating=payload.rating,
        comment=payload.comment,
    )
    MLService.invalidate()
    return _enrich(review, db)


@router.get("/freelancer/{freelancer_id}", response_model=FreelancerReviewsOut)
def list_freelancer_reviews(freelancer_id: int, db: DbDep) -> FreelancerReviewsOut:
    reviews = ReviewRepository.get_by_freelancer(db, freelancer_id)
    average = round(sum(r.rating for r in reviews) / len(reviews), 2) if reviews else None
    return FreelancerReviewsOut(
        average_rating=average,
        count=len(reviews),
        reviews=[_enrich(r, db) for r in reviews],
    )
