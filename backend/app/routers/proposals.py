from fastapi import APIRouter, HTTPException, status

from app.core.dependencies import CurrentUser, DbDep
from app.models.user import User
from app.repositories.job_repo import JobRepository
from app.repositories.proposal_repo import ProposalRepository
from app.repositories.review_repo import ReviewRepository
from app.repositories.user_repo import UserRepository
from app.repositories.wallet_repo import WalletRepository
from app.schemas.ml import RankedProposal, RankedProposalsOut
from app.schemas.proposal import ProposalCreate, ProposalOut
from app.services.ml_service import MLService

router = APIRouter(prefix="/proposals", tags=["proposals"])


def _enrich(proposal, db) -> ProposalOut:
    out = ProposalOut.model_validate(proposal)
    freelancer = UserRepository.get_by_id(db, proposal.freelancer_id)
    out.freelancer_name = freelancer.name if freelancer else None
    return out


@router.post("/", response_model=ProposalOut, status_code=201)
def create_proposal(payload: ProposalCreate, current_user: CurrentUser, db: DbDep) -> ProposalOut:
    if current_user.role != "freelancer":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only freelancer accounts can apply for jobs. Please make sure you are signed in with a freelancer account.")

    job = JobRepository.get_by_id(db, payload.job_id)
    if job is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="The job you're trying to apply to doesn't exist or has been removed.")

    existing = ProposalRepository.get_by_job_and_freelancer(db, payload.job_id, current_user.id)
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="You have already submitted a proposal for this job. You cannot apply twice.")

    proposal = ProposalRepository.create(
        db,
        job_id=payload.job_id,
        freelancer_id=current_user.id,
        cover_letter=payload.cover_letter,
        delivery_days=payload.delivery_days,
        bid_amount=payload.bid_amount,
    )
    MLService.invalidate()
    return _enrich(proposal, db)


@router.get("/job/{job_id}", response_model=list[ProposalOut])
def list_proposals_for_job(job_id: int, db: DbDep) -> list[ProposalOut]:
    proposals = ProposalRepository.get_by_job(db, job_id)
    return [_enrich(p, db) for p in proposals]


@router.get("/job/{job_id}/ranked", response_model=RankedProposalsOut)
def list_ranked_proposals_for_job(job_id: int, current_user: CurrentUser, db: DbDep) -> RankedProposalsOut:
    """Proposals for a job, ranked by the model's predicted probability of a successful hire."""
    job = JobRepository.get_by_id(db, job_id)
    if job is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="This job could not be found. It may have been closed or removed.")
    if job.buyer_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can only view rankings for jobs that you posted.")

    proposals = {p.id: p for p in ProposalRepository.get_by_job(db, job_id)}
    models = MLService.models(db)
    if set(proposals) != {p.id for p in models.snap.proposals_by_job.get(job_id, [])}:
        MLService.invalidate()  # proposals changed since the models were trained
        models = MLService.models(db)

    reviews = {r.proposal_id: r.rating for r in ReviewRepository.get_by_job(db, job_id)}
    ranked = []
    for prediction in models.ranker.rank_job(job_id):
        proposal = proposals.get(prediction["proposal_id"])
        if proposal is None:
            continue
        base = _enrich(proposal, db).model_dump()
        ranked.append(RankedProposal(**base, **prediction, review_rating=reviews.get(proposal.id)))
    return RankedProposalsOut(proposals=ranked, model_info=models.ranker.model_info)


@router.get("/freelancer/{freelancer_id}", response_model=list[ProposalOut])
def list_proposals_by_freelancer(freelancer_id: int, db: DbDep) -> list[ProposalOut]:
    proposals = ProposalRepository.get_by_freelancer(db, freelancer_id)
    return [_enrich(p, db) for p in proposals]


@router.put("/{proposal_id}/status")
def update_proposal_status(
    proposal_id: int,
    status_value: str,
    current_user: CurrentUser,
    db: DbDep,
) -> ProposalOut:
    if status_value not in ("accepted", "rejected"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Please choose either 'Accept' or 'Reject' as the proposal status.")

    proposal = ProposalRepository.get_by_id(db, proposal_id)
    if proposal is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="This proposal could not be found. It may have been withdrawn or removed.")

    # Only the buyer who owns the job can accept/reject
    job = JobRepository.get_by_id(db, proposal.job_id)
    if job is None or job.buyer_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can only accept or reject proposals for jobs that you posted.")

    # When accepting, transfer funds from buyer wallet to freelancer wallet
    if status_value == "accepted":
        buyer_wallet = WalletRepository.get_or_create(db, current_user.id)
        if buyer_wallet.balance < proposal.bid_amount:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Insufficient wallet balance. You need ৳{proposal.bid_amount:.2f} but only have ৳{buyer_wallet.balance:.2f}. Please deposit funds first.",
            )

        freelancer_wallet = WalletRepository.get_or_create(db, proposal.freelancer_id)

        # Deduct from buyer
        WalletRepository.update_balance(db, buyer_wallet, -proposal.bid_amount)
        WalletRepository.add_transaction(
            db, buyer_wallet.id, -proposal.bid_amount, "payment",
            description=f"Payment for: {job.title}",
            reference_id=f"proposal_{proposal.id}",
        )

        # Credit freelancer
        WalletRepository.update_balance(db, freelancer_wallet, proposal.bid_amount)
        WalletRepository.add_transaction(
            db, freelancer_wallet.id, proposal.bid_amount, "earning",
            description=f"Earned from: {job.title}",
            reference_id=f"proposal_{proposal.id}",
        )

    updated = ProposalRepository.update_status(db, proposal, status_value)
    MLService.invalidate()
    return _enrich(updated, db)
