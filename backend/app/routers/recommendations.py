from fastapi import APIRouter, HTTPException, Query, status

from app.core.dependencies import CurrentUser, DbDep
from app.ml.fraud import HIGH_RISK
from app.repositories.job_repo import JobRepository
from app.schemas.job import JobOut
from app.schemas.ml import FreelancerSummary, RecommendedFreelancer, RecommendedJob, RecommendedJobsOut
from app.services.ml_service import MLService

router = APIRouter(prefix="/recommendations", tags=["recommendations"])


@router.get("/jobs", response_model=RecommendedJobsOut)
def recommend_jobs(
    current_user: CurrentUser,
    db: DbDep,
    limit: int = Query(10, ge=1, le=50),
) -> RecommendedJobsOut:
    """Jobs ranked for the signed-in freelancer by profile text, skills and past success."""
    if current_user.role != "freelancer":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Job recommendations are only available for freelancer accounts.")

    models = MLService.models(db)
    result = models.matcher.recommend_jobs(current_user.id, limit)
    return RecommendedJobsOut(
        recommendations=[
            RecommendedJob(job=JobOut.model_validate(models.snap.jobs[r["job_id"]]), **r)
            for r in result["recommendations"]
        ],
        suggested_searches=result["suggested_searches"],
    )


@router.get("/freelancers/job/{job_id}", response_model=list[RecommendedFreelancer])
def recommend_freelancers(
    job_id: int,
    current_user: CurrentUser,
    db: DbDep,
    limit: int = Query(8, ge=1, le=50),
) -> list[RecommendedFreelancer]:
    """Freelancers best suited to one of the signed-in buyer's jobs."""
    job = JobRepository.get_by_id(db, job_id)
    if job is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="This job could not be found. It may have been closed or removed.")
    if job.buyer_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can only see recommendations for jobs that you posted.")

    models = MLService.models(db)
    if job_id not in models.snap.jobs:  # posted after the models were trained
        MLService.invalidate()
        models = MLService.models(db)

    # Never recommend accounts the fraud detector considers high risk
    risky = {uid for uid in models.snap.users if models.fraud.risk(uid) >= HIGH_RISK}
    results = []
    for r in models.matcher.recommend_freelancers(job_id, limit, exclude=risky):
        user = models.snap.users[r["freelancer_id"]]
        stats = models.snap.freelancer_stats(user.id)
        summary = FreelancerSummary(
            id=user.id,
            name=user.name,
            tagline=user.tagline,
            skills=user.skills,
            profile_pic=user.profile_pic,
            average_rating=round(stats.avg_rating, 2) if stats.avg_rating is not None else None,
            review_count=stats.n_reviews,
            jobs_completed=stats.n_accepted,
        )
        results.append(RecommendedFreelancer(freelancer=summary, **r))
    return results
