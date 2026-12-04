from fastapi import APIRouter, Form, HTTPException, status

from app.core.dependencies import DbDep
from app.repositories.job_repo import JobRepository
from app.schemas.job import JobOut, JobUpdate
from app.services.ml_service import MLService

router = APIRouter(prefix="/jobs", tags=["jobs"])


@router.get("/", response_model=list[JobOut])
def list_jobs(db: DbDep) -> list[JobOut]:
    return [JobOut.model_validate(j) for j in JobRepository.get_all(db)]


@router.post("/", response_model=JobOut, status_code=201)
def create_job(
    title: str = Form(...),
    description: str = Form(None),
    category: str = Form(None),
    budget_type: str = Form(None),
    budget_min: float | None = Form(None),
    budget_max: float | None = Form(None),
    deadline: str = Form(None),
    skills: str = Form(None),
    buyer_id: int = Form(...),
    db: DbDep = None,  # type: ignore[assignment]
) -> JobOut:
    job = JobRepository.create(
        db,
        title=title,
        description=description,
        category=category,
        budget_type=budget_type,
        budget_min=budget_min,
        budget_max=budget_max,
        deadline=deadline,
        skills=skills,
        buyer_id=buyer_id,
    )
    MLService.invalidate()
    return JobOut.model_validate(job)


@router.get("/buyer/{buyer_id}", response_model=list[JobOut])
def list_jobs_by_buyer(buyer_id: int, db: DbDep) -> list[JobOut]:
    return [JobOut.model_validate(j) for j in JobRepository.get_by_buyer(db, buyer_id)]


@router.get("/{job_id}", response_model=JobOut)
def get_job(job_id: int, db: DbDep) -> JobOut:
    job = JobRepository.get_by_id(db, job_id)
    if job is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="This job could not be found. It may have been closed or removed.")
    return JobOut.model_validate(job)


@router.put("/{job_id}", response_model=JobOut)
def update_job(job_id: int, payload: JobUpdate, db: DbDep) -> JobOut:
    job = JobRepository.get_by_id(db, job_id)
    if job is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="The job you're trying to update could not be found.")
    updated = JobRepository.update(db, job, payload.model_dump(exclude_none=True))
    MLService.invalidate()
    return JobOut.model_validate(updated)


@router.delete("/{job_id}", status_code=204)
def delete_job(job_id: int, db: DbDep) -> None:
    job = JobRepository.get_by_id(db, job_id)
    if job is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="The job you're trying to delete could not be found.")
    JobRepository.delete(db, job)
    MLService.invalidate()
