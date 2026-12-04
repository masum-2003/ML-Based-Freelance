"""
One-command setup for CreativeHut on a new machine.

Usage:
    cd backend
    python setup_db.py          # create tables only
    python setup_db.py --seed   # create tables + insert dummy data

Prerequisites:
    1. PostgreSQL running with a database called 'creative_hut'
    2. .env file configured with the correct DATABASE_URL
    3. pip install -r requirements.txt
"""

import sys

from app.database.session import Base, engine
from app.database.sync_schema import sync_schema

# Import all models so Base.metadata knows about them
import app.models  # noqa: F401


def main() -> None:
    print("Creating tables (if they don't exist)...")
    Base.metadata.create_all(bind=engine)

    print("Syncing missing columns...")
    sync_schema(engine, Base)

    print("Database schema is up to date.")

    if "--seed" in sys.argv:
        print("\nRunning seed script...")
        # Import here to avoid loading seed data unless requested
        import seed  # noqa: F401 — seed.py runs on import via its __main__ guard

        # If seed.py doesn't auto-execute, call it explicitly
        if hasattr(seed, "main"):
            seed.main()
        print("Seeding complete.")
    else:
        print("Tip: run with --seed to also insert dummy data.")


if __name__ == "__main__":
    main()
