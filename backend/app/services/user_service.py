from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.gig import Gig
from app.repositories.gig_repo import GigRepository
from app.repositories.user_repo import UserRepository
from app.schemas.user import UserOut


TOP_FREELANCER_LIMIT = 6


class UserService:
    @staticmethod
    def get_user_or_404(db: Session, user_id: int):
        user = UserRepository.get_by_id(db, user_id)
        if user is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="This user profile could not be found."
            )
        return user

    @staticmethod
    def get_top_freelancers(db: Session) -> list[dict]:
        freelancers = UserRepository.get_freelancers(db)
        result = []

        for user in freelancers[:TOP_FREELANCER_LIMIT]:
            gigs: list[Gig] = GigRepository.get_by_user(db, user.id)
            gig_list = [
                {
                    "title": g.title,
                    "price": g.price,
                    "delivery": g.delivery or "3 days",
                }
                for g in gigs[:3]
            ]
            result.append(
                {
                    "id": user.id,
                    "name": user.name,
                    "email": user.email,
                    "skill": user.skills.split(",")[0].strip() if user.skills else "Freelancer",
                    "rating": 4.8,
                    "reviews": max(len(gigs) * 3, 5),
                    "gigs": gig_list,
                    "profile_pic": user.profile_pic,
                }
            )

        return result
