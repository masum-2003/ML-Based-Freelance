from fastapi import APIRouter, Form, HTTPException, status

from app.core.dependencies import DbDep
from app.repositories.course_repo import CourseRepository, EnrollmentRepository
from app.schemas.course import CourseOut
from app.schemas.enrollment import EnrollmentOut

router = APIRouter(tags=["courses & enrollments"])


# ── Courses ───────────────────────────────────────────────────────────────────

courses_router = APIRouter(prefix="/courses")


@courses_router.get("/", response_model=list[CourseOut])
def list_courses(db: DbDep) -> list[CourseOut]:
    return [CourseOut.model_validate(c) for c in CourseRepository.get_all(db)]


@courses_router.get("/{course_id}", response_model=CourseOut)
def get_course(course_id: int, db: DbDep) -> CourseOut:
    course = CourseRepository.get_by_id(db, course_id)
    if course is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="This course could not be found. It may have been removed."
        )
    return CourseOut.model_validate(course)


# ── Enrollments ───────────────────────────────────────────────────────────────

enrollments_router = APIRouter(prefix="/enrollments")


@enrollments_router.get("/{user_id}", response_model=list[EnrollmentOut])
def get_my_enrollments(user_id: int, db: DbDep) -> list[EnrollmentOut]:
    return [
        EnrollmentOut.model_validate(e)
        for e in EnrollmentRepository.get_by_user(db, user_id)
    ]


@enrollments_router.post("/", response_model=EnrollmentOut, status_code=201)
def enroll(
    user_id: int = Form(...),
    course_id: int = Form(...),
    db: DbDep = None,  # type: ignore[assignment]
) -> EnrollmentOut:
    existing = EnrollmentRepository.get_by_user_and_course(db, user_id, course_id)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You are already enrolled in this course.",
        )
    enrollment = EnrollmentRepository.create(db, user_id=user_id, course_id=course_id)
    return EnrollmentOut.model_validate(enrollment)
