"""
Demo data for the ML features (recommendations, proposal ranking, fraud detection).

Adds, on top of the base seed (python seed.py):
  - budget ranges for the seeded jobs
  - ratings for accepted proposals
  - a hiring history (past jobs with accepted + rejected proposals and reviews)
    so the proposal-success model has real outcomes to learn from
  - two suspicious accounts and a shill buyer for the fraud detector to catch

Safe to run more than once — every step checks whether it already ran.

Usage:
    cd backend
    python seed_ml_demo.py
"""

from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.database.session import Base, SessionLocal, engine
from app.database.sync_schema import sync_schema
from app.models import Gig, Job, Message, Proposal, Review, User
from seed_reports import seed_reports

BUDGETS = {
    "E-commerce Website for Local Fashion Brand": (25000, 40000),
    "Mobile App for Food Delivery Startup": (20000, 35000),
    "SEO Optimisation for Garment Export Website": (6000, 10000),
    "Brand Identity for New Tea Company": (6000, 12000),
    "Social Media Campaign for Eid Collection": (8000, 15000),
    "Content Writing for Corporate Blog": (4000, 8000),
}

SEED_REVIEWS = {
    "E-commerce Website for Local Fashion Brand": (5, "Delivered a polished bilingual store ahead of schedule. SSLCommerz integration worked flawlessly."),
    "Brand Identity for New Tea Company": (5, "Beautiful branding that captures exactly the heritage feel we wanted."),
}

GENERIC_COVER = "Hello sir, I am expert in this work. I can do it perfectly. Please give me the job. Thank you."


def _user(db: Session, email: str) -> User | None:
    return db.query(User).filter(User.email == email).first()


def _add_job_with_proposals(db: Session, buyer: User, job_data: dict, proposals: list[dict], created: datetime) -> None:
    deadline = (created + timedelta(days=30)).date().isoformat()
    job = Job(**job_data, buyer_id=buyer.id, created_at=created, deadline=deadline)
    db.add(job)
    db.flush()
    for i, pd in enumerate(proposals):
        review = pd.pop("review", None)
        proposal = Proposal(job_id=job.id, created_at=created + timedelta(hours=6 + i * 5), **pd)
        db.add(proposal)
        db.flush()
        if review:
            db.add(Review(
                proposal_id=proposal.id, job_id=job.id, buyer_id=buyer.id,
                freelancer_id=proposal.freelancer_id, rating=review[0], comment=review[1],
                created_at=created + timedelta(days=12),
            ))


def seed_ml_demo(db: Session | None = None) -> None:
    owns_session = db is None
    if owns_session:
        Base.metadata.create_all(bind=engine)
        sync_schema(engine, Base)  # add columns introduced after the database was created
        db = SessionLocal()

    try:
        now = datetime.now(timezone.utc)
        rahat, farhan = _user(db, "buyer@now.com"), _user(db, "farhan@now.com")
        sumaiya, tanvir, nusrat = _user(db, "freelancer@now.com"), _user(db, "tanvir@now.com"), _user(db, "nusrat@now.com")
        if not all([rahat, farhan, sumaiya, tanvir, nusrat]):
            print("⚠  Base seed users not found — run `python seed.py` first.")
            return

        print("\n🤖 Seeding ML demo data...")

        # ── 1. Budget ranges ─────────────────────────────────────────────
        for job in db.query(Job).filter(Job.title.in_(BUDGETS), Job.budget_min.is_(None)).all():
            job.budget_min, job.budget_max = BUDGETS[job.title]
            print(f"  ✓ Budget for \"{job.title}\"")

        # ── 2. Ratings for accepted seed proposals ───────────────────────
        for title, (rating, comment) in SEED_REVIEWS.items():
            job = db.query(Job).filter(Job.title == title).first()
            proposal = job and db.query(Proposal).filter(Proposal.job_id == job.id, Proposal.status == "accepted").first()
            if proposal and not db.query(Review).filter(Review.proposal_id == proposal.id).first():
                db.add(Review(proposal_id=proposal.id, job_id=job.id, buyer_id=job.buyer_id,
                              freelancer_id=proposal.freelancer_id, rating=rating, comment=comment))
                print(f"  ✓ {rating}★ review on \"{title}\"")
        db.flush()

        if _user(db, "arif@now.com"):
            db.commit()
            print("⚠  Hiring history and suspicious accounts already seeded. Skipping the rest.")
            seed_reports(db)
            return

        # A fresh base seed creates every account "now"; give them a realistic
        # age so the history below (and fraud detection) is consistent
        for user in (rahat, farhan, sumaiya, tanvir, nusrat):
            created = user.created_at.replace(tzinfo=timezone.utc) if user.created_at.tzinfo is None else user.created_at
            if created > now - timedelta(days=100):
                user.created_at = now - timedelta(days=180)

        # ── 3. Another legitimate freelancer ─────────────────────────────
        arif = User(
            name="Arif Rahman", email="arif@now.com", hashed_password=hash_password("password123"),
            role="freelancer", is_verified=True, created_at=now - timedelta(days=200),
            tagline="WordPress & PHP Developer · Rajshahi",
            bio="WordPress developer with five years of experience building business websites, blogs and WooCommerce stores for clients in Bangladesh and abroad.",
            skills="WordPress, PHP, MySQL, WooCommerce, Elementor",
        )
        db.add(arif)
        db.flush()
        db.add(Gig(title="WordPress Website Setup & Customisation", category="Web Development", price=7000,
                   revisions=3, delivery="5 days", user_id=arif.id,
                   description="Complete WordPress site setup with theme customisation, Elementor pages, basic SEO and speed optimisation."))

        # ── 4. Hiring history (accepted + rejected outcomes with ratings) ─
        print("\n📈 Creating hiring history...")
        history = [
            (rahat, {"title": "Landing Page for Ramadan Sale", "category": "Web Development", "budget_type": "fixed",
                     "budget_min": 8000, "budget_max": 12000,
                     "skills": "React, Tailwind CSS, Responsive Design",
                     "description": "A fast, responsive landing page for our Ramadan sale with countdown timer, product highlights and a newsletter sign-up."},
             [{"freelancer_id": sumaiya.id, "bid_amount": 10000, "delivery_days": 6, "status": "accepted",
               "cover_letter": "I have built several React + Tailwind landing pages with countdown timers and newsletter integrations. I can deliver a responsive, fast-loading page within six days and share progress daily.",
               "review": (5, "Fast, responsive and pixel-perfect. Will hire again.")},
              {"freelancer_id": arif.id, "bid_amount": 15000, "delivery_days": 14, "status": "rejected", "cover_letter": GENERIC_COVER}]),
            (farhan, {"title": "Company Profile Brochure Design", "category": "Graphic Design", "budget_type": "fixed",
                      "budget_min": 4000, "budget_max": 7000,
                      "skills": "Illustrator, Print Design, Branding",
                      "description": "Eight-page company profile brochure for our garment business, print-ready with our brand colours."},
             [{"freelancer_id": tanvir.id, "bid_amount": 6000, "delivery_days": 5, "status": "accepted",
               "cover_letter": "I design print-ready brochures in Illustrator regularly and can follow your existing branding. You will get an eight-page layout, two revision rounds and print-ready files.",
               "review": (4, "Great design, one revision took a little longer than expected.")},
              {"freelancer_id": arif.id, "bid_amount": 9000, "delivery_days": 10, "status": "rejected", "cover_letter": GENERIC_COVER}]),
            (farhan, {"title": "WordPress Blog Setup for Travel Agency", "category": "Web Development", "budget_type": "fixed",
                      "budget_min": 5000, "budget_max": 9000,
                      "skills": "WordPress, Elementor, SEO",
                      "description": "Set up a WordPress blog for our travel agency with an Elementor theme, booking enquiry form and basic SEO."},
             [{"freelancer_id": arif.id, "bid_amount": 7000, "delivery_days": 5, "status": "accepted",
               "cover_letter": "WordPress and Elementor are my daily tools. I will set up the blog, build the enquiry form, configure Yoast SEO and hand over a short training video for your team.",
               "review": (4, "Solid WordPress work and helpful handover.")},
              {"freelancer_id": sumaiya.id, "bid_amount": 14000, "delivery_days": 8, "status": "rejected",
               "cover_letter": "I can build this as a custom React site instead of WordPress for better performance."}]),
            (rahat, {"title": "Product Description Copywriting", "category": "Content Writing", "budget_type": "fixed",
                     "budget_min": 3000, "budget_max": 6000,
                     "skills": "Copywriting, SEO Writing, E-commerce",
                     "description": "Fifty SEO-friendly product descriptions for our e-commerce catalogue of fashion items."},
             [{"freelancer_id": nusrat.id, "bid_amount": 4500, "delivery_days": 7, "status": "accepted",
               "cover_letter": "I write SEO-friendly e-commerce copy for fashion brands and can match your tone of voice. Fifty descriptions in seven days, with keyword research included.",
               "review": (5, "Excellent copy, our product pages convert noticeably better.")},
              {"freelancer_id": tanvir.id, "bid_amount": 5500, "delivery_days": 12, "status": "rejected",
               "cover_letter": "Writing is not my main skill, but I can try to help with this project."}]),
            (rahat, {"title": "Facebook Ad Creatives for Winter Sale", "category": "Marketing", "budget_type": "fixed",
                     "budget_min": 5000, "budget_max": 9000,
                     "skills": "Facebook Ads, Canva, Copywriting",
                     "description": "Ten Facebook and Instagram ad creatives with copy for our winter collection sale."},
             [{"freelancer_id": nusrat.id, "bid_amount": 7000, "delivery_days": 6, "status": "accepted",
               "cover_letter": "I run Facebook ad campaigns for fashion brands and design creatives in Canva. You will get ten ad variations with copy tested for Bangladeshi audiences.",
               "review": (5, "Creative, data-driven and on time.")},
              {"freelancer_id": arif.id, "bid_amount": 8500, "delivery_days": 9, "status": "rejected", "cover_letter": GENERIC_COVER}]),
        ]
        for i, (buyer, job_data, proposals) in enumerate(history):
            _add_job_with_proposals(db, buyer, job_data, proposals, now - timedelta(days=90 - i * 10))
            print(f"  ✓ Past job: \"{job_data['title']}\"")

        # ── 5. Suspicious accounts ───────────────────────────────────────
        print("\n🚩 Creating suspicious accounts for fraud detection...")
        quick = User(
            name="Quick Earn BD", email="quickearn.bd@now.com", hashed_password=hash_password("password123"),
            role="freelancer", is_verified=False, created_at=now - timedelta(hours=26),
            tagline="Fast cheap work 100% guaranteed",
            bio="100% guaranteed results in 1 hour! Contact me on WhatsApp +8801712345678 for special discount. Advance payment required, pay outside the platform to avoid fees.",
            skills="Logo Design, Web Development, SEO, Content Writing, Mobile Apps",
        )
        rafi = User(
            name="Rafi Star", email="rafi.star@now.com", hashed_password=hash_password("password123"),
            role="freelancer", is_verified=True, created_at=now - timedelta(days=12),
            tagline="Top Rated Designer", bio="Logo and social media post designer.",
            skills="Logo Design, Social Media Posts",
        )
        karim = User(
            name="Karim Traders", email="karim.traders@now.com", hashed_password=hash_password("password123"),
            role="buyer", is_verified=True, created_at=now - timedelta(days=11),
            bio="Trading company.",
        )
        db.add_all([quick, rafi, karim])
        db.flush()

        db.add(Gig(title="Professional Logo in 1 Hour", category="Graphic Design", price=300, revisions=99,
                   delivery="1 hour", user_id=quick.id,
                   description="Any logo in 1 hour, guaranteed. Message me on telegram t.me/quickearnbd for faster reply."))

        # Copy-paste proposals on every open job, all within a few hours
        filled = {p.job_id for p in db.query(Proposal).filter(Proposal.status == "accepted").all()}
        open_jobs = [j for j in db.query(Job).all() if j.id not in filled and j.buyer_id != quick.id]
        spam_letter = ("Dear sir, I am expert in all type of work with 100% guaranteed result. I will finish fast. "
                       "Contact me on WhatsApp +8801712345678 for advance payment and discount.")
        for i, job in enumerate(open_jobs):
            db.add(Proposal(job_id=job.id, freelancer_id=quick.id, cover_letter=spam_letter, delivery_days=1,
                            bid_amount=500, status="pending", created_at=now - timedelta(hours=20 - i)))
        for i, buyer in enumerate([rahat, farhan, karim]):
            db.add(Message(sender_id=quick.id, receiver_id=buyer.id, is_read=False, created_at=now - timedelta(hours=10 - i),
                           content="Hi! I can do your project cheaper outside CreativeHut. Message me on WhatsApp 01712345678, advance payment only."))

        # Review farm: shill buyer hires Rafi for tiny jobs and leaves 5★ reviews in a burst
        for i in range(5):
            created = now - timedelta(days=2, hours=i)
            _add_job_with_proposals(
                db, karim,
                {"title": f"Small design task #{i + 1}", "category": "Graphic Design", "budget_type": "fixed",
                 "budget_min": 200, "budget_max": 500, "skills": "Logo Design",
                 "description": "Small task."},
                [{"freelancer_id": rafi.id, "bid_amount": 300, "delivery_days": 1, "status": "accepted",
                  "cover_letter": "Done.", "review": (5, "Excellent!!! Best designer!!!")}],
                created,
            )
        # The farm's reviews all land within a few hours of each other
        db.flush()
        for i, review in enumerate(db.query(Review).filter(Review.freelancer_id == rafi.id).all()):
            review.created_at = now - timedelta(days=1, hours=i)
        for i, receiver in enumerate([sumaiya, tanvir, nusrat]):
            db.add(Message(sender_id=karim.id, receiver_id=receiver.id, is_read=False, created_at=now - timedelta(hours=5 - i),
                           content="Join our team and earn 50k per month! Registration fee only 500 tk, send to my bkash 01811223344."))

        db.commit()
        print("  ✓ Quick Earn BD (spam/scam profile), Rafi Star (review farm), Karim Traders (shill buyer)")
        seed_reports(db)
        print("\n✅ ML demo data seeded. Extra login: arif@now.com / password123")
    except Exception as e:
        db.rollback()
        print(f"\n❌ ML demo seed failed: {e}")
        raise
    finally:
        if owns_session:
            db.close()


if __name__ == "__main__":
    seed_ml_demo()
