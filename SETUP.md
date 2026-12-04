# CreativeHut — Setup Guide

A full-stack freelancing platform built with **FastAPI** (backend) and **React + Vite** (frontend).

---

## Prerequisites

Make sure these are installed on your machine before starting:

| Tool         | Version  | Download                                      |
|--------------|----------|-----------------------------------------------|
| Python       | 3.12+    | https://www.python.org/downloads/             |
| Node.js      | 18+      | https://nodejs.org/                            |
| PostgreSQL   | 15+      | https://www.postgresql.org/download/           |
| Git          | any      | https://git-scm.com/                           |

---

## 1. Clone the Repository

```bash
git clone <repo-url>
cd creative-hut
```

---

## 2. Database Setup

Open **pgAdmin** or **psql** and create a new database:

```sql
CREATE DATABASE creative_hut;
```

> The default connection string expects PostgreSQL running on `localhost:5432` with user `postgres` and password `123456`. If yours is different, update `DATABASE_URL` in step 3.

---

## 3. Backend Setup

### 3.1 Navigate to the backend folder

```bash
cd backend
```

### 3.2 Create a virtual environment (recommended)

```bash
python -m venv venv
```

Activate it:

- **Windows (PowerShell):** `.\venv\Scripts\Activate.ps1`
- **Windows (CMD):** `.\venv\Scripts\activate.bat`
- **macOS / Linux:** `source venv/bin/activate`

### 3.3 Install dependencies

```bash
pip install -r requirements.txt
```

### 3.4 Configure environment variables

Copy the example and fill in your values:

```bash
cp .env.example .env
```

Or create a `.env` file in the `backend/` folder with:

```
DATABASE_URL=postgresql://postgres:123456@localhost:5432/creative_hut
SECRET_KEY=your-super-secret-key-change-me-use-openssl-rand-hex-32
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=1440
UPLOAD_DIR=uploads

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

SSLCOMMERZ_STORE_ID=testbox
SSLCOMMERZ_STORE_PASSWD=qwerty
SSLCOMMERZ_INIT_URL=https://sandbox.sslcommerz.com/gwprocess/v4/api.php

BACKEND_URL=http://localhost:8000
FRONTEND_URL=http://localhost:5173

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASSWORD=your_gmail_app_password
SMTP_FROM_NAME=CreativeHut
```

#### How to get a Gmail App Password (for email verification & password reset)

1. Go to https://myaccount.google.com → **Security** → **2-Step Verification** (enable it first)
2. Scroll down to **App passwords**
3. Create one for "Mail" → "Other" → name it "CreativeHut"
4. Copy the 16-character password (no spaces) into `SMTP_PASSWORD`

> If you leave `SMTP_USER` and `SMTP_PASSWORD` empty, the app still works — emails just won't be sent (a warning is logged instead).

### 3.5 Initialize the database

This creates all tables and adds any missing columns automatically:

```bash
python setup_db.py
```

### 3.6 Seed the database (test/demo data)

This populates the database with demo users, gigs, jobs, courses, wallets and proposals. Images are uploaded to Cloudinary if it's configured. Otherwise the original image URLs are used, and new uploads are stored in `backend/uploads/`. Cloudinary is optional.

```bash
python seed.py
```

#### Seed accounts (all use password `password123`)

| Email               | Role       |
|---------------------|------------|
| admin@now.com       | Admin      |
| buyer@now.com       | Buyer      |
| freelancer@now.com  | Freelancer |
| tanvir@now.com      | Freelancer |
| nusrat@now.com      | Freelancer |
| farhan@now.com      | Buyer      |
| arif@now.com        | Freelancer |

`seed.py` also runs `seed_ml_demo.py`, which adds data for the ML features: job budget ranges, ratings, a hiring history (accepted and rejected proposals), and three suspicious accounts (`quickearn.bd@now.com`, `rafi.star@now.com`, `karim.traders@now.com`) for fraud detection to catch. If your database was seeded before these features existed, run it on its own. It is safe to run more than once:

```bash
python seed_ml_demo.py
```

### 3.7 Verify seed users

Since the app requires email verification, all seed users need to be marked as verified:

```bash
python verify_users.py
```

Other options:

```bash
python verify_users.py --all              # verify ALL unverified accounts
python verify_users.py someone@email.com  # verify a specific account
```

### 3.8 Start the backend server

```bash
uvicorn app.main:app --reload
```

The API will be running at **http://localhost:8000**.

You can view the interactive API docs at http://localhost:8000/docs.

---

## 4. Frontend Setup

### 4.1 Open a new terminal and navigate to the frontend folder

```bash
cd frontend
```

### 4.2 Install dependencies

```bash
npm install
```

### 4.3 Configure environment variables

Create a `.env` file in the `frontend/` folder:

```
VITE_API_URL=http://localhost:8000
```

### 4.4 Start the development server

```bash
npm run dev
```

The app will be running at **http://localhost:5173**.

---

## 5. Quick Start (TL;DR)

Run these commands in order from the project root:

```bash
# Terminal 1 — Backend
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1          # Windows PowerShell
pip install -r requirements.txt
python setup_db.py
python seed.py
python verify_users.py
uvicorn app.main:app --reload

# Terminal 2 — Frontend
cd frontend
npm install
npm run dev
```

Then open http://localhost:5173 and sign in with `buyer@now.com` / `password123`.

---

## 6. Project Structure

```
creative-hut/
├── backend/
│   ├── app/
│   │   ├── core/           # Config, security, dependencies
│   │   ├── database/       # DB session, schema sync
│   │   ├── models/         # SQLAlchemy models
│   │   ├── repositories/   # Database query layer
│   │   ├── routers/        # API endpoints
│   │   ├── schemas/        # Pydantic request/response models
│   │   ├── services/       # Business logic (auth, email, etc.)
│   │   └── main.py         # FastAPI app entry point
│   ├── seed.py             # Populates DB with demo data
│   ├── setup_db.py         # Creates tables + syncs schema
│   ├── verify_users.py     # Marks users as email-verified
│   ├── requirements.txt
│   └── .env
├── frontend/
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── hooks/          # Custom React hooks
│   │   ├── layout/         # Root and Dashboard layouts
│   │   ├── lib/            # API client, utilities
│   │   ├── pages/          # All page components
│   │   │   ├── admin/      # Admin dashboard pages
│   │   │   ├── buyer/      # Buyer dashboard pages
│   │   │   ├── freelancer/ # Freelancer dashboard pages
│   │   │   └── shared/     # Wallet, Messages (shared)
│   │   ├── providers/      # AuthProvider context
│   │   ├── router/         # React Router config
│   │   └── types/          # TypeScript interfaces
│   ├── package.json
│   └── .env
└── SETUP.md                # ← You are here
```

---

## 7. Key Features

- **Authentication** — JWT-based with email verification and password reset (branded HTML emails)
- **Role-based dashboards** — Separate views for Buyer, Freelancer, and Admin
- **Gig marketplace** — Freelancers create gigs with Cloudinary image hosting
- **Job posting & proposals** — Buyers post jobs, freelancers submit proposals
- **Wallet system** — Buyers deposit via SSLCommerz, funds transfer to freelancers on proposal acceptance, freelancers withdraw earnings
- **Messaging** — Direct messages between buyers and freelancers
- **Courses** — Course catalog with enrollment
- **Reviews** — Buyers rate freelancers (1–5★) after accepting their proposal

### ML features (`backend/app/ml/`)

Models train in-process from the database and are cached for 2 minutes. They retrain right away after relevant writes.

- **Job & talent matching** (`matching.py`) — TF-IDF content model over profiles, gigs and job posts, combined with skill overlap, similarity to past winning jobs, category experience and reputation. Freelancers get recommended jobs and suggested searches (Browse Jobs, Dashboard). Buyers get recommended freelancers per job (My Projects → *Find talent*). API: `GET /recommendations/jobs`, `GET /recommendations/freelancers/job/{job_id}`.
- **Fraud & fake-profile detection** (`fraud.py`) — An XGBoost classifier (trained on synthetic scam archetypes plus admin verdicts) and an Isolation Forest anomaly detector, plus explainable rules. Signals include proposal bursts, copy-paste cover letters, review velocity, review rings, off-platform contact details, scam phrases and underpriced gigs. Admin page: *Fraud Detection*. Each verdict retrains the model. API: `GET /admin/fraud/`, `PUT /admin/fraud/{user_id}/label`.
- **Proposal ranking & success probability** (`proposal_ranking.py`) — Logistic regression trained on past accept/reject outcomes, with a cold-start prior that fades as real data grows. Buyers see proposals ranked with a "92% Match" score, a factor breakdown, and highlights and concerns. API: `GET /proposals/job/{job_id}/ranked`.

The ML libraries (`numpy`, `scikit-learn`, `xgboost`) are in `requirements.txt`. If xgboost can't be installed, fraud detection falls back to scikit-learn's GradientBoosting.

---

## 8. Troubleshooting

| Problem | Solution |
|---------|----------|
| `psycopg2` install fails | Install `PostgreSQL` dev headers, or use `psycopg2-binary` (already in requirements) |
| Port 5432 connection refused | Make sure PostgreSQL service is running |
| "relation does not exist" errors | Run `python setup_db.py` to create/sync tables |
| Seed users can't log in | Run `python verify_users.py` to mark them as verified |
| Emails not sending | Set `SMTP_USER` and `SMTP_PASSWORD` in `.env` (Gmail App Password) |
| Frontend can't reach backend | Ensure `.env` has `VITE_API_URL=http://localhost:8000` and backend is running |
| CORS errors | Backend allows `localhost:5173` by default — check `ALLOWED_ORIGINS` in `app/core/config.py` |
