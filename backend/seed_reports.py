"""
Demo data for the user-report review queue (ML-assisted fraud reporting).

Creates open and already-resolved reports so the admin "Reports" page has
something to show and the risk model has a few admin-verified labels:
  - Quick Earn BD: reported by six users for payment scams (should rank first)
  - Karim Traders: fake job / registration-fee complaints, one already confirmed
  - Rafi Star: fake reviews
  - Nusrat Jahan: a "brigade" of similar complaints from accounts whose earlier
    reports were dismissed, against a freelancer with a clean history
    (shows that the model does not simply count complaints)
  - Farhan Rahman: a single harassment complaint (low risk)

Safe to run more than once: it does nothing if any report already exists.

Usage:
    cd backend
    python seed_reports.py
"""

from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.database.session import Base, SessionLocal, engine
from app.database.sync_schema import sync_schema
from app.models import User, UserReport

import app.models  # noqa: F401


def _user(db: Session, email: str) -> User | None:
    return db.query(User).filter(User.email == email).first()


def seed_reports(db: Session | None = None) -> None:
    owns_session = db is None
    if owns_session:
        Base.metadata.create_all(bind=engine)
        sync_schema(engine, Base)  # adds users.is_suspended / warning_count to an existing database
        db = SessionLocal()
    try:
        if db.query(UserReport).first():
            print("⚠  User reports already seeded. Skipping.")
            return
        u = {key: _user(db, email) for key, email in {
            "rahat": "buyer@now.com", "farhan": "farhan@now.com", "sumaiya": "freelancer@now.com",
            "tanvir": "tanvir@now.com", "nusrat": "nusrat@now.com", "arif": "arif@now.com",
            "quick": "quickearn.bd@now.com", "rafi": "rafi.star@now.com", "karim": "karim.traders@now.com",
        }.items()}
        missing = [k for k, v in u.items() if v is None]
        if missing:
            print(f"⚠  Demo users missing ({', '.join(missing)}). Run `python seed_ml_demo.py` (it also adds these reports).")
            return

        print("\n🚨 Seeding user reports...")
        now = datetime.now(timezone.utc)

        def report(reporter, reported, category, description, hours_ago, evidence=None, resolved=None):
            r = UserReport(
                reporter_id=u[reporter].id, reported_user_id=u[reported].id, category=category,
                description=description, evidence=evidence, created_at=now - timedelta(hours=hours_ago),
                status="open",
            )
            if resolved:
                action, note, resolved_hours_ago = resolved
                r.status = "resolved"
                r.admin_action = action
                r.admin_note = note
                r.confirmed = action in ("warn", "suspend")
                r.final_category = category
                r.resolved_at = now - timedelta(hours=resolved_hours_ago)
            db.add(r)

        # ── Already resolved (these are the admin-verified training labels) ──
        report("sumaiya", "karim", "fake_job",
               "He offered me a job but asked for a registration fee of 500 taka through bkash before I could start.",
               hours_ago=24 * 8, evidence="Chat screenshot: 'send to my bkash 01811223344'",
               resolved=("warn", "Asked for a registration fee in chat. Warned.", 24 * 7))
        report("karim", "tanvir", "payment_scam",
               "This freelancer took my money and did not deliver the logo, please block him.",
               hours_ago=24 * 9, resolved=("dismiss", "Logo was delivered on time; buyer never released payment.", 24 * 8))
        report("quick", "sumaiya", "harassment",
               "She is rude and sends bad messages, please remove her account.",
               hours_ago=20, resolved=("dismiss", "No such messages found in the chat history.", 18))
        u["karim"].warning_count = (u["karim"].warning_count or 0) + 1

        # ── Quick Earn BD: six payment-scam complaints in two days ──
        scam_reports = [
            ("rahat", "He asked me to pay 5,000 taka in advance on WhatsApp outside CreativeHut and then stopped replying.", 30),
            ("farhan", "Took advance payment of 2000 tk through bkash and never delivered the logo. Not answering calls.", 26),
            ("sumaiya", "Messaged me to work outside the platform and asked for advance payment first, then blocked me.", 20),
            ("tanvir", "Asked for 3000 taka advance payment via nagad, then disappeared without doing any work.", 14),
            ("nusrat", "He wants clients to pay outside CreativeHut to avoid fees. One of my clients lost money to him.", 9),
            ("arif", "Payment scam: took advance money from my friend and vanished, same WhatsApp number in his profile.", 4),
        ]
        for reporter, text, hours in scam_reports:
            report(reporter, "quick", "payment_scam", text, hours, evidence="WhatsApp +8801712345678")

        # ── Karim Traders: more fake-job complaints (one was confirmed before) ──
        report("tanvir", "karim", "fake_job",
               "Fake job offer: join our team and earn 50k per month, but first pay a 500 tk registration fee.", 6,
               evidence="Message received in CreativeHut chat")
        report("nusrat", "karim", "fake_job",
               "Asked for a registration fee by bkash before giving any work. This job is not real.", 5)

        # ── Rafi Star: fake reviews ──
        report("tanvir", "rafi", "fake_account",
               "All of his five star reviews come from the same buyer within a few hours. Fake reviews to look top rated.", 12)

        # ── Nusrat Jahan: a brigade of near-identical complaints from low-credibility accounts ──
        report("karim", "nusrat", "payment_scam",
               "This freelancer is a scammer, she took my money and did not deliver. Block her.", 3)
        report("quick", "nusrat", "payment_scam",
               "This freelancer is a scammer, she took money and did not deliver anything. Block her account.", 2.5)
        report("rafi", "nusrat", "payment_scam",
               "Scammer freelancer, took my money and did not deliver. Please block her.", 2)

        # ── Farhan Rahman: one harassment complaint ──
        report("arif", "farhan", "harassment",
               "The client was rude when I asked for more time and used some bad words in the chat.", 16)

        db.commit()
        print("  ✓ 16 reports (13 open, 3 resolved, 1 warning on Karim Traders)")
    except Exception as e:
        db.rollback()
        print(f"\n❌ Report seed failed: {e}")
        raise
    finally:
        if owns_session:
            db.close()


if __name__ == "__main__":
    seed_reports()
