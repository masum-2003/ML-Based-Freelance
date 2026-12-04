from sqlalchemy.orm import Session

from app.models.course import Course
from app.models.enrollment import Enrollment


class CourseRepository:
    @staticmethod
    def get_all(db: Session) -> list[Course]:
        return db.query(Course).all()

    @staticmethod
    def get_by_id(db: Session, course_id: int) -> Course | None:
        return db.query(Course).filter(Course.id == course_id).first()


class EnrollmentRepository:
    @staticmethod
    def get_by_user(db: Session, user_id: int) -> list[Enrollment]:
        return db.query(Enrollment).filter(Enrollment.user_id == user_id).all()

    @staticmethod
    def get_by_user_and_course(
        db: Session, user_id: int, course_id: int
    ) -> Enrollment | None:
        return (
            db.query(Enrollment)
            .filter(Enrollment.user_id == user_id, Enrollment.course_id == course_id)
            .first()
        )

    @staticmethod
    def create(db: Session, user_id: int, course_id: int) -> Enrollment:
        enrollment = Enrollment(user_id=user_id, course_id=course_id)
        db.add(enrollment)
        db.commit()
        db.refresh(enrollment)
        return enrollment
