"""
Verify all seed users in the database.

Usage:
    cd backend
    python verify_users.py              # verify all seed accounts
    python verify_users.py --all        # verify ALL unverified accounts
    python verify_users.py user@email   # verify a specific email
"""

import sys

from app.database.session import SessionLocal
from app.models.user import User

SEED_EMAILS = [
    "admin@now.com",
    "buyer@now.com",
    "freelancer@now.com",
    "tanvir@now.com",
    "nusrat@now.com",
    "farhan@now.com",
]


def main() -> None:
    db = SessionLocal()
    try:
        if len(sys.argv) > 1 and sys.argv[1] == "--all":
            count = (
                db.query(User)
                .filter(User.is_verified == False)
                .update({"is_verified": True}, synchronize_session="fetch")
            )
            db.commit()
            print(f"Verified {count} account(s).")

        elif len(sys.argv) > 1 and "@" in sys.argv[1]:
            email = sys.argv[1]
            user = db.query(User).filter(User.email == email).first()
            if not user:
                print(f"No account found with email: {email}")
                return
            if user.is_verified:
                print(f"{email} is already verified.")
                return
            user.is_verified = True
            db.commit()
            print(f"Verified: {email}")

        else:
            count = (
                db.query(User)
                .filter(User.email.in_(SEED_EMAILS))
                .update({"is_verified": True}, synchronize_session="fetch")
            )
            db.commit()
            print(f"Verified {count} seed account(s): {', '.join(SEED_EMAILS)}")

    finally:
        db.close()


if __name__ == "__main__":
    main()
