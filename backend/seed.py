"""
Seed script for CreativeHut — populates the database with professional
Bangladeshi-themed dummy data and uploads images to Cloudinary.

Usage:
    cd backend
    python seed.py
"""

import cloudinary
import cloudinary.uploader
import bcrypt

from app.core.cloudinary import cloudinary_configured
from app.core.config import settings
from app.database.session import SessionLocal, engine, Base
from app.models import User, Gig, Job, Course, Wallet, WalletTransaction, Proposal
from seed_ml_demo import seed_ml_demo
from app.database.sync_schema import sync_schema

# ── Cloudinary config ────────────────────────────────────────────────────────

cloudinary.config(
    cloud_name=settings.CLOUDINARY_CLOUD_NAME,
    api_key=settings.CLOUDINARY_API_KEY,
    api_secret=settings.CLOUDINARY_API_SECRET,
    secure=True,
)


def upload_from_url(url: str, folder: str, public_id: str) -> str:
    """Download an image from URL and upload to Cloudinary, returning secure_url."""
    if not cloudinary_configured():
        # No Cloudinary account configured — link the original image instead
        return url
    print(f"  ↑ Uploading {public_id} to creative_hut/{folder}...")
    result = cloudinary.uploader.upload(
        url,
        folder=f"creative_hut/{folder}",
        public_id=public_id,
        overwrite=True,
        resource_type="image",
    )
    return result["secure_url"]


# ── Shared password ──────────────────────────────────────────────────────────

PASSWORD = "password123"
HASHED = bcrypt.hashpw(PASSWORD.encode(), bcrypt.gensalt()).decode()

# ── Image URLs (royalty-free / Unsplash-style placeholders) ──────────────────

# Profile pics — professional headshot style via UI Faces / DiceBear
PROFILE_PICS = {
    "buyer": "https://api.dicebear.com/9.x/notionists/png?seed=Rahat&size=256&backgroundColor=c0aede",
    "freelancer": "https://api.dicebear.com/9.x/notionists/png?seed=Sumaiya&size=256&backgroundColor=b6e3f4",
    "admin": "https://api.dicebear.com/9.x/notionists/png?seed=Admin&size=256&backgroundColor=ffd5dc",
    "freelancer2": "https://api.dicebear.com/9.x/notionists/png?seed=Tanvir&size=256&backgroundColor=d1d4f9",
    "freelancer3": "https://api.dicebear.com/9.x/notionists/png?seed=Nusrat&size=256&backgroundColor=c0aede",
    "buyer2": "https://api.dicebear.com/9.x/notionists/png?seed=Farhan&size=256&backgroundColor=ffd5dc",
}

# Gig thumbnail images — professional work samples
GIG_IMAGES = {
    "web_dev": "https://images.unsplash.com/photo-1547658719-da2b51169166?w=600&h=400&fit=crop",
    "graphic_design": "https://images.unsplash.com/photo-1626785774573-4b799315345d?w=600&h=400&fit=crop",
    "marketing": "https://images.unsplash.com/photo-1533750349088-cd871a92f312?w=600&h=400&fit=crop",
    "content_writing": "https://images.unsplash.com/photo-1455390582262-044cdead277a?w=600&h=400&fit=crop",
    "mobile_app": "https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?w=600&h=400&fit=crop",
    "ui_ux": "https://images.unsplash.com/photo-1586717791821-3f44a563fa4c?w=600&h=400&fit=crop",
    "ecommerce": "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=600&h=400&fit=crop",
    "seo": "https://images.unsplash.com/photo-1562577309-4932fdd64cd1?w=600&h=400&fit=crop",
}

# Course thumbnails
COURSE_IMAGES = {
    "python": "https://images.unsplash.com/photo-1526379095098-d400fd0bf935?w=600&h=400&fit=crop",
    "react": "https://images.unsplash.com/photo-1633356122102-3fe601e05bd2?w=600&h=400&fit=crop",
    "figma": "https://images.unsplash.com/photo-1609921212029-bb5a28e60960?w=600&h=400&fit=crop",
    "digital_marketing": "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=600&h=400&fit=crop",
}


def seed():
    Base.metadata.create_all(bind=engine)
    sync_schema(engine, Base)  # add columns introduced after the database was created
    db = SessionLocal()

    try:
        # ── Check if already seeded ──────────────────────────────────────
        existing = db.query(User).filter(User.email == "buyer@now.com").first()
        if existing:
            print("⚠  Base data already seeded (buyer@now.com exists). Adding any missing ML demo data...")
            seed_ml_demo(db)  # safe to repeat: skips the parts that already exist
            return

        print("🌱 Starting seed...")

        # ══════════════════════════════════════════════════════════════════
        # 1. UPLOAD IMAGES TO CLOUDINARY
        # ══════════════════════════════════════════════════════════════════
        if cloudinary_configured():
            print("\n📸 Uploading images to Cloudinary...")
        else:
            print("\n📸 Cloudinary not configured — using original image URLs")

        profile_urls = {}
        for key, url in PROFILE_PICS.items():
            profile_urls[key] = upload_from_url(url, "profile_pics", f"seed_{key}")

        gig_urls = {}
        for key, url in GIG_IMAGES.items():
            gig_urls[key] = upload_from_url(url, "gigs", f"seed_{key}")

        course_urls = {}
        for key, url in COURSE_IMAGES.items():
            course_urls[key] = upload_from_url(url, "courses", f"seed_{key}")

        # ══════════════════════════════════════════════════════════════════
        # 2. CREATE USERS
        # ══════════════════════════════════════════════════════════════════
        print("\n👥 Creating users...")

        admin = User(
            name="CreativeHut Admin",
            email="admin@now.com",
            hashed_password=HASHED,
            role="admin",
            is_verified=True,
            bio="Platform administrator for CreativeHut — Bangladesh's premier freelancing marketplace.",
            tagline="Platform Administrator",
            profile_pic=profile_urls["admin"],
        )

        buyer = User(
            name="Rahat Ahmed",
            email="buyer@now.com",
            hashed_password=HASHED,
            role="buyer",
            is_verified=True,
            bio="Founder of a Dhaka-based tech startup specialising in e-commerce solutions for local businesses. Always looking for talented freelancers to bring innovative ideas to life.",
            skills="Project Management, Business Strategy, E-commerce",
            tagline="Tech Startup Founder · Dhaka",
            profile_pic=profile_urls["buyer"],
        )

        freelancer = User(
            name="Sumaiya Akter",
            email="freelancer@now.com",
            hashed_password=HASHED,
            role="freelancer",
            phone_number="+8801012345678",
            is_verified=True,
            bio="Full-stack developer with 4+ years of experience building web and mobile applications. Passionate about clean UI and scalable backend systems. Based in Chittagong, working with clients across Bangladesh and beyond.",
            skills="React, Node.js, Python, Figma, Tailwind CSS, PostgreSQL",
            tagline="Full-Stack Developer · Chittagong",
            profile_pic=profile_urls["freelancer"],
        )

        freelancer2 = User(
            name="Tanvir Hasan",
            email="tanvir@now.com",
            hashed_password=HASHED,
            role="freelancer",
            phone_number="+8801787654321",
            is_verified=True,
            bio="Creative graphic designer and branding specialist from Sylhet. Over 3 years crafting logos, posters, and complete brand identities for SMEs across Bangladesh.",
            skills="Graphic Design, Logo Design, Adobe Illustrator, Photoshop, Branding",
            tagline="Graphic Designer · Sylhet",
            profile_pic=profile_urls["freelancer2"],
        )

        freelancer3 = User(
            name="Nusrat Jahan",
            email="nusrat@now.com",
            hashed_password=HASHED,
            role="freelancer",
            phone_number="+8801911223344",
            is_verified=True,
            bio="Digital marketing expert and SEO specialist based in Rajshahi. Helping Bangladeshi businesses grow their online presence through data-driven strategies.",
            skills="SEO, Social Media Marketing, Content Strategy, Google Ads, Facebook Ads",
            tagline="Digital Marketer · Rajshahi",
            profile_pic=profile_urls["freelancer3"],
        )

        buyer2 = User(
            name="Farhan Rahman",
            email="farhan@now.com",
            hashed_password=HASHED,
            role="buyer",
            is_verified=True,
            bio="Managing director of a garment export house in Gazipur. Looking for digital solutions to modernise our supply chain and customer-facing platforms.",
            skills="Supply Chain, Textile Industry, Business Development",
            tagline="Garment Industry Executive · Gazipur",
            profile_pic=profile_urls["buyer2"],
        )

        db.add_all([admin, buyer, freelancer, freelancer2, freelancer3, buyer2])
        db.flush()  # get IDs

        print(f"  ✓ Admin:       id={admin.id}")
        print(f"  ✓ Buyer:       id={buyer.id} (buyer@now.com)")
        print(f"  ✓ Freelancer:  id={freelancer.id} (freelancer@now.com)")
        print(f"  ✓ Freelancer2: id={freelancer2.id} (tanvir@now.com)")
        print(f"  ✓ Freelancer3: id={freelancer3.id} (nusrat@now.com)")
        print(f"  ✓ Buyer2:      id={buyer2.id} (farhan@now.com)")

        # ══════════════════════════════════════════════════════════════════
        # 3. CREATE WALLETS
        # ══════════════════════════════════════════════════════════════════
        print("\n💰 Creating wallets...")

        wallets = {}
        for user_obj, balance in [
            (admin, 0.0),
            (buyer, 5000.0),
            (freelancer, 12500.0),
            (freelancer2, 3200.0),
            (freelancer3, 7800.0),
            (buyer2, 8500.0),
        ]:
            w = Wallet(user_id=user_obj.id, balance=balance)
            db.add(w)
            wallets[user_obj.id] = w

        db.flush()

        # Wallet transactions for buyer
        buyer_wallet = wallets[buyer.id]
        db.add(WalletTransaction(wallet_id=buyer_wallet.id, amount=10000.0, transaction_type="deposit", description="SSLCommerz deposit"))
        db.add(WalletTransaction(wallet_id=buyer_wallet.id, amount=-5000.0, transaction_type="payment", description="Payment for e-commerce project"))

        # Wallet transactions for freelancer
        fl_wallet = wallets[freelancer.id]
        db.add(WalletTransaction(wallet_id=fl_wallet.id, amount=8000.0, transaction_type="earning", description="Earned from web development project"))
        db.add(WalletTransaction(wallet_id=fl_wallet.id, amount=5000.0, transaction_type="deposit", description="SSLCommerz deposit"))
        db.add(WalletTransaction(wallet_id=fl_wallet.id, amount=-500.0, transaction_type="withdrawal", description="Withdrawal via bKash"))

        # Wallet transactions for freelancer2
        fl2_wallet = wallets[freelancer2.id]
        db.add(WalletTransaction(wallet_id=fl2_wallet.id, amount=3200.0, transaction_type="earning", description="Earned from logo design project"))

        # Wallet transactions for freelancer3
        fl3_wallet = wallets[freelancer3.id]
        db.add(WalletTransaction(wallet_id=fl3_wallet.id, amount=7800.0, transaction_type="earning", description="Earned from SEO campaign"))

        db.flush()

        # ══════════════════════════════════════════════════════════════════
        # 4. CREATE GIGS
        # ══════════════════════════════════════════════════════════════════
        print("\n🎨 Creating gigs...")

        gigs_data = [
            # Sumaiya's gigs
            {
                "title": "Professional React Website Development",
                "description": "I will build a modern, responsive website using React, Tailwind CSS, and Node.js. Includes mobile-first design, SEO optimisation, and deployment to your preferred hosting. Perfect for startups and small businesses in Bangladesh looking for global-standard web presence.",
                "category": "Web Development",
                "price": 15000,
                "revisions": 3,
                "delivery": "7",
                "image_path": gig_urls["web_dev"],
                "user_id": freelancer.id,
            },
            {
                "title": "Full-Stack E-commerce Solution",
                "description": "Complete e-commerce platform with product management, cart, checkout, SSLCommerz/bKash payment integration, and admin dashboard. Built with React + FastAPI + PostgreSQL. Ideal for Bangladeshi businesses going online.",
                "category": "Web Development",
                "price": 35000,
                "revisions": 5,
                "delivery": "14",
                "image_path": gig_urls["ecommerce"],
                "user_id": freelancer.id,
            },
            {
                "title": "Cross-Platform Mobile App with React Native",
                "description": "I will develop a performant mobile application for both Android and iOS using React Native. Features include push notifications, real-time chat, and REST API integration. Designed with Bangladeshi users in mind.",
                "category": "Web Development",
                "price": 25000,
                "revisions": 4,
                "delivery": "10",
                "image_path": gig_urls["mobile_app"],
                "user_id": freelancer.id,
            },
            # Tanvir's gigs
            {
                "title": "Creative Logo & Brand Identity Design",
                "description": "Professional logo design with complete brand guidelines, colour palette, and typography selection. I specialise in creating memorable visual identities for Bangladeshi startups, restaurants, and SMEs. Delivery includes all source files.",
                "category": "Graphic Design",
                "price": 5000,
                "revisions": 5,
                "delivery": "3",
                "image_path": gig_urls["graphic_design"],
                "user_id": freelancer2.id,
            },
            {
                "title": "Modern UI/UX Design for Web & Mobile",
                "description": "User-centred interface design in Figma with interactive prototypes, wireframes, and a handoff-ready design system. I focus on clean aesthetics that appeal to South Asian audiences while maintaining international standards.",
                "category": "Graphic Design",
                "price": 12000,
                "revisions": 4,
                "delivery": "5",
                "image_path": gig_urls["ui_ux"],
                "user_id": freelancer2.id,
            },
            # Nusrat's gigs
            {
                "title": "Complete SEO Audit & Optimisation",
                "description": "Comprehensive SEO analysis, keyword research (Bangla + English), on-page optimisation, and a 30-day action plan to boost your Google ranking. Tailored for Bangladeshi businesses targeting both local and international markets.",
                "category": "Marketing",
                "price": 8000,
                "revisions": 2,
                "delivery": "5",
                "image_path": gig_urls["seo"],
                "user_id": freelancer3.id,
            },
            {
                "title": "Social Media Marketing Campaign",
                "description": "Strategic social media marketing across Facebook, Instagram, and LinkedIn. Includes content calendar, ad creatives, audience targeting, and monthly performance reports. Experienced with Bangladeshi consumer behaviour and trends.",
                "category": "Marketing",
                "price": 10000,
                "revisions": 3,
                "delivery": "7",
                "image_path": gig_urls["marketing"],
                "user_id": freelancer3.id,
            },
            {
                "title": "Professional Content Writing & Copywriting",
                "description": "Engaging blog posts, website copy, and marketing content in English and Bangla. SEO-optimised writing that drives traffic and conversions. Specialising in tech, lifestyle, and business niches for the Bangladeshi market.",
                "category": "Content Writing",
                "price": 3000,
                "revisions": 3,
                "delivery": "3",
                "image_path": gig_urls["content_writing"],
                "user_id": freelancer3.id,
            },
        ]

        gig_objects = []
        for gd in gigs_data:
            g = Gig(**gd)
            db.add(g)
            gig_objects.append(g)

        db.flush()
        for g in gig_objects:
            print(f"  ✓ Gig: \"{g.title}\" (৳{g.price})")

        # ══════════════════════════════════════════════════════════════════
        # 5. CREATE JOBS (posted by buyers)
        # ══════════════════════════════════════════════════════════════════
        print("\n💼 Creating jobs...")

        jobs_data = [
            # Rahat's jobs
            {
                "title": "E-commerce Website for Local Fashion Brand",
                "description": "Need a full e-commerce website for our upcoming Bangladeshi fashion brand 'DhakaCouture'. Must include product catalogue, cart functionality, SSLCommerz payment gateway, and a responsive mobile experience. Bangla and English language support preferred.",
                "category": "Web Development",
                "budget_type": "fixed",
                "deadline": "2026-05-15",
                "skills": "React, Node.js, SSLCommerz, Tailwind CSS",
                "buyer_id": buyer.id,
            },
            {
                "title": "Mobile App for Food Delivery Startup",
                "description": "We are building a food delivery platform targeting Dhaka and Chittagong. Need a React Native app with real-time order tracking, push notifications, and rider management. Backend API will be provided.",
                "category": "Web Development",
                "budget_type": "fixed",
                "deadline": "2026-06-30",
                "skills": "React Native, Firebase, Google Maps API",
                "buyer_id": buyer.id,
            },
            {
                "title": "SEO Optimisation for Garment Export Website",
                "description": "Our garment export company website needs comprehensive SEO work to rank better internationally. Need keyword research, on-page optimisation, backlink strategy, and monthly reporting. Target markets: USA, UK, EU.",
                "category": "Marketing",
                "budget_type": "monthly",
                "deadline": "2026-05-01",
                "skills": "SEO, Google Analytics, Ahrefs, Content Strategy",
                "buyer_id": buyer.id,
            },
            # Farhan's jobs
            {
                "title": "Brand Identity for New Tea Company",
                "description": "Launching a premium Bangladeshi tea brand called 'Surma Valley Tea'. Need complete branding — logo, packaging design, colour scheme, and brand guidelines. The design should reflect Bangladeshi heritage with a modern premium feel.",
                "category": "Graphic Design",
                "budget_type": "fixed",
                "deadline": "2026-04-25",
                "skills": "Logo Design, Branding, Packaging, Illustrator",
                "buyer_id": buyer2.id,
            },
            {
                "title": "Social Media Campaign for Eid Collection",
                "description": "Looking for a digital marketer to run our Eid-ul-Fitr collection campaign across Facebook and Instagram. Need ad creatives, audience targeting for Bangladesh, and campaign management for 3 weeks.",
                "category": "Marketing",
                "budget_type": "fixed",
                "deadline": "2026-04-20",
                "skills": "Facebook Ads, Instagram Marketing, Canva, Copywriting",
                "buyer_id": buyer2.id,
            },
            {
                "title": "Content Writing for Corporate Blog",
                "description": "Need 10 high-quality blog posts (1000-1500 words each) about sustainable fashion and the Bangladeshi garment industry. Topics include ethical manufacturing, worker welfare, and eco-friendly fabrics. Must be SEO-optimised.",
                "category": "Content Writing",
                "budget_type": "fixed",
                "deadline": "2026-05-10",
                "skills": "Content Writing, SEO Writing, Research, English",
                "buyer_id": buyer2.id,
            },
        ]

        job_objects = []
        for jd in jobs_data:
            j = Job(**jd)
            db.add(j)
            job_objects.append(j)

        db.flush()
        for j in job_objects:
            print(f"  ✓ Job: \"{j.title}\"")

        # ══════════════════════════════════════════════════════════════════
        # 6. CREATE PROPOSALS
        # ══════════════════════════════════════════════════════════════════
        print("\n📝 Creating proposals...")

        proposals_data = [
            # Sumaiya applies to e-commerce job
            {
                "job_id": job_objects[0].id,
                "freelancer_id": freelancer.id,
                "cover_letter": "Assalamu Alaikum! I am Sumaiya, a full-stack developer based in Chittagong with extensive experience building e-commerce platforms. I have integrated SSLCommerz in multiple projects and can deliver a bilingual (Bangla/English) responsive website within the deadline. I would love to discuss your requirements in detail.",
                "delivery_days": 12,
                "bid_amount": 30000,
                "status": "accepted",
            },
            # Sumaiya applies to mobile app job
            {
                "job_id": job_objects[1].id,
                "freelancer_id": freelancer.id,
                "cover_letter": "Hi Rahat bhai, I have built several React Native apps including a ride-sharing prototype and a local delivery tracking system. I am confident I can build a robust food delivery app with real-time features. Let us connect to discuss the project scope.",
                "delivery_days": 20,
                "bid_amount": 25000,
                "status": "pending",
            },
            # Tanvir applies to brand identity job
            {
                "job_id": job_objects[3].id,
                "freelancer_id": freelancer2.id,
                "cover_letter": "Assalamu Alaikum! I am Tanvir from Sylhet — a region famous for its tea gardens. I would be thrilled to design the brand identity for Surma Valley Tea. I understand the Bangladeshi heritage aesthetic and can blend it with modern premium design sensibilities. My portfolio includes branding work for several local food and beverage brands.",
                "delivery_days": 5,
                "bid_amount": 8000,
                "status": "accepted",
            },
            # Nusrat applies to SEO job
            {
                "job_id": job_objects[2].id,
                "freelancer_id": freelancer3.id,
                "cover_letter": "Hello! I am Nusrat, an SEO specialist with experience optimising websites for international audiences. I have worked with several garment export companies and understand the industry terminology. I can deliver a comprehensive audit and actionable strategy within the first week.",
                "delivery_days": 7,
                "bid_amount": 8000,
                "status": "pending",
            },
            # Nusrat applies to social media campaign
            {
                "job_id": job_objects[4].id,
                "freelancer_id": freelancer3.id,
                "cover_letter": "Assalamu Alaikum Farhan bhai! I have managed multiple Eid campaigns for fashion brands in Bangladesh and know exactly how to target the right audience during the festive season. I can handle everything from ad creative design to budget optimisation and performance reporting.",
                "delivery_days": 21,
                "bid_amount": 10000,
                "status": "pending",
            },
            # Nusrat applies to content writing job
            {
                "job_id": job_objects[5].id,
                "freelancer_id": freelancer3.id,
                "cover_letter": "Hi! I am a content writer with a background in sustainable fashion research. I have written extensively about the RMG sector in Bangladesh and can produce well-researched, SEO-optimised articles that showcase your company's commitment to ethical practices.",
                "delivery_days": 14,
                "bid_amount": 5000,
                "status": "pending",
            },
            # Tanvir applies to Eid social media campaign too
            {
                "job_id": job_objects[4].id,
                "freelancer_id": freelancer2.id,
                "cover_letter": "Assalamu Alaikum! While I primarily focus on graphic design, I also create social media ad creatives and manage campaigns. I can design eye-catching visuals for your Eid collection and handle the campaign setup on Facebook and Instagram.",
                "delivery_days": 18,
                "bid_amount": 7500,
                "status": "pending",
            },
        ]

        for pd in proposals_data:
            p = Proposal(**pd)
            db.add(p)

        db.flush()
        print(f"  ✓ {len(proposals_data)} proposals created")

        # ══════════════════════════════════════════════════════════════════
        # 7. CREATE COURSES
        # ══════════════════════════════════════════════════════════════════
        print("\n📚 Creating courses...")

        courses_data = [
            {
                "title": "Python for Beginners — Bangla",
                "description": "Learn Python programming from scratch with explanations in Bangla. Covers variables, loops, functions, OOP, file handling, and a final project building a simple CLI application. Perfect for Bangladeshi students starting their coding journey.",
                "category": "Programming",
                "price": 0,
                "instructor": "Sumaiya Akter",
                "thumbnail": course_urls["python"],
            },
            {
                "title": "React.js Masterclass — Build Modern Web Apps",
                "description": "Comprehensive React course covering hooks, context API, routing, state management with Redux, and deployment. Build 3 real-world projects including an e-commerce frontend. Tailored examples for Bangladeshi developers.",
                "category": "Web Development",
                "price": 1500,
                "instructor": "Sumaiya Akter",
                "thumbnail": course_urls["react"],
            },
            {
                "title": "UI/UX Design with Figma",
                "description": "Master Figma from beginner to advanced. Learn design principles, wireframing, prototyping, design systems, and developer handoff. Includes a case study designing a mobile app for a Dhaka-based ride-sharing service.",
                "category": "Design",
                "price": 1200,
                "instructor": "Tanvir Hasan",
                "thumbnail": course_urls["figma"],
            },
            {
                "title": "Digital Marketing for Bangladeshi Businesses",
                "description": "Practical digital marketing course tailored for the Bangladeshi market. Covers Facebook & Instagram ads, Google Ads, SEO basics, email marketing, and analytics. Real case studies from local brands.",
                "category": "Marketing",
                "price": 800,
                "instructor": "Nusrat Jahan",
                "thumbnail": course_urls["digital_marketing"],
            },
        ]

        for cd in courses_data:
            c = Course(**cd)
            db.add(c)

        db.flush()
        for cd in courses_data:
            print(f"  ✓ Course: \"{cd['title']}\" (৳{cd['price']})")

        # ══════════════════════════════════════════════════════════════════
        # COMMIT
        # ══════════════════════════════════════════════════════════════════
        db.commit()
        print("\n✅ Seed completed successfully!")
        print(f"\n🔑 Login credentials (all accounts use the same password):")
        print(f"   Buyer:      buyer@now.com      / {PASSWORD}")
        print(f"   Freelancer: freelancer@now.com  / {PASSWORD}")
        print(f"   Admin:      admin@now.com       / {PASSWORD}")
        print(f"   Buyer 2:    farhan@now.com      / {PASSWORD}")
        print(f"   Freelancer: tanvir@now.com      / {PASSWORD}")
        print(f"   Freelancer: nusrat@now.com       / {PASSWORD}")

        # Ratings, hiring history and suspicious accounts for the ML features
        seed_ml_demo(db)

    except Exception as e:
        db.rollback()
        print(f"\n❌ Seed failed: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed()
