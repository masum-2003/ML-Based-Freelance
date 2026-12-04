# CreativeHut — Demo Guide

CreativeHut is a freelancing marketplace (FastAPI + PostgreSQL backend, React + TypeScript frontend) with three machine-learning features:

1. **Job & talent matching**: a recommender system
2. **Scam & fake-profile detection**: fraud and anomaly detection
3. **Proposal ranking & success probability**: shows buyers a "92% Match" score

This guide covers how to run the project, a step-by-step demo script, and how each model works.

---

## 1. Run it

Full instructions are in [SETUP.md](SETUP.md). The short version:

**Needs:** Python 3.12+, Node.js 18+, PostgreSQL 15+, and an internet connection (seed images load from the web).

1. Create a PostgreSQL database named `creative_hut`.
2. Backend:
   ```bash
   cd backend
   python -m venv venv
   venv\Scripts\activate            # macOS/Linux: source venv/bin/activate
   pip install -r requirements.txt
   copy .env.example .env           # macOS/Linux: cp .env.example .env
   ```
   Edit `DATABASE_URL` in `.env` to match your PostgreSQL username and password. Everything else can stay as is. Cloudinary and email are optional.
   ```bash
   python setup_db.py
   python seed.py
   python verify_users.py
   uvicorn app.main:app --reload
   ```
3. Frontend, in a second terminal:
   ```bash
   cd frontend
   npm install
   copy .env.example .env           # macOS/Linux: cp .env.example .env
   npm run dev
   ```
4. Open http://localhost:5173

## 2. Demo accounts

Every account's password is `password123`.

| Account | Role | Use it to show |
|---|---|---|
| `farhan@now.com` | Buyer | Proposal ranking ("% Match"), rating a freelancer |
| `buyer@now.com` | Buyer | Recommended freelancers for a job, posting a job with a budget |
| `freelancer@now.com` | Freelancer | Recommended jobs, suggested searches |
| `arif@now.com` | Freelancer | Recommended jobs for a different skill set |
| `admin@now.com` | Admin | Fraud detection dashboard |

The seed also creates three **suspicious accounts** for the fraud detector to find: `quickearn.bd@now.com`, `rafi.star@now.com` and `karim.traders@now.com`.

---

## 3. Demo script (about 10 minutes)

### A. Proposal ranking & success probability

1. Sign in as **farhan@now.com**, then go to **My Projects**.
2. Click **"3 proposals"** on *Social Media Campaign for Eid Collection*.
3. Show that proposals are **ranked by predicted success**:
   - **Nusrat Jahan**: about 98% Match, marked **Top pick**. She covers all 4 required skills, her bid is within budget, and she has 5★ reviews.
   - **Tanvir Hasan**: about 75%. Relevant work, but fewer of the required skills.
   - **Quick Earn BD**: about 1%. Its bid is far below budget, it matches none of the skills, and its account is flagged by fraud detection.
4. Click **Show score breakdown** to show the 10 factors behind a score.
5. Optional: **Accept** Tanvir's proposal, then rate him with the stars. Ratings feed back into all three models.

### B. Job & talent matching

1. Still as a buyer (or as **buyer@now.com**), go to **My Projects** and click **Find talent** on *Mobile App for Food Delivery Startup*.
2. Show the ranked freelancers with match %, matched skills and reasons. Sumaiya (React Native developer) comes first. The suspicious accounts are **never recommended**.
3. Sign in as **freelancer@now.com**, then go to **Browse Jobs**:
   - The **"Recommended for you"** section shows jobs with a % match badge.
   - Point out the **suggested searches** chips and the **Best match** sort.
   - Open a job to show **"Why this matches you"**: matched skills and skills to learn.
4. **Live demo:** as a buyer, **Post a Job** that matches a freelancer's skills (e.g. skills `React, Node.js, Tailwind CSS`, budget 10000–20000). Then sign in as `freelancer@now.com`: it appears near the top of their recommendations. Back as the buyer, use **Find talent** on it.

### C. Scam & fake-profile detection

1. Sign in as **admin@now.com** and open **Fraud Detection** in the sidebar.
2. The three suspicious accounts are at the top with **high risk (about 93–98)**. Normal users score about 10–15. Expand a row with the arrow:
   - **Quick Earn BD**: scam phrases ("100% guaranteed", "advance payment"), a WhatsApp number in its profile and messages, copy-pasted proposals, a gig priced 94% below the category median, and an unverified email.
   - **Rafi Star**: a **review farm**. Five 5★ reviews within 24 hours, all from the same buyer.
   - **Karim Traders**: a **shill buyer**. It left those reviews in a burst and mass-messages freelancers asking for a "registration fee".
3. Each row shows three model scores: the supervised classifier, the anomaly detector and the rule signals.
4. Click **Fraud** or **Legit** to record a verdict. Explain that verdicts become **training labels** and the model retrains immediately.

---

## 4. How the models work

All ML code is in `backend/app/ml/`. Models are trained inside the backend from the live database. Training takes well under a second. Models are cached for 2 minutes and retrain right away after relevant changes (new job, proposal, decision, review or admin verdict).

### Job & talent matching (`matching.py`)
A **hybrid content-based recommender**:
- **TF-IDF text similarity** (scikit-learn) between job posts and freelancer profiles. A profile includes the bio, tagline, skills, gigs, and the titles of jobs the freelancer has won.
- **Skill overlap** between the job's required skills, with fuzzy matching for things like "React.js" vs "React".
- **Historical success:** similarity between the job and the jobs the freelancer was previously hired for.
- **Category experience** and **reputation** (smoothed average rating and hire rate).

Score = 35% skills + 25% text + 15% history + 10% category + 15% reputation.

### Fraud detection (`fraud.py`)
Builds 19 behavioural features per account. Examples: account age, proposals per day, most proposals in 24 hours, cover-letter similarity, review velocity, how often the same reviewer repeats, contact details in text, scam phrases, and gig price vs. the category median. Three signals are blended:
- **XGBoost classifier** (supervised), 60%
- **Isolation Forest** anomaly detector (unsupervised), 25%
- **Rules** (transparent; they also generate the explanations), 15%

Risk of 65 or more is **high**, 35–64 is **medium**, and below 35 is **low**.

### Proposal ranking (`proposal_ranking.py`)
A **logistic-regression** model predicts P(proposal gets accepted) from 10 features: skill match, relevance of the cover letter, past ratings, hire rate, experience, budget fit, delivery time, cover-letter quality, profile completeness and fraud risk. The predicted probability is shown as "% Match". The model's coefficients produce the highlights and concerns.

### Likely questions

**"Where does the training data come from? The platform is tiny."**
This is the **cold-start problem**. Each model combines real platform data with **synthetic samples**:
- **Proposal ranking:** trains on real accept/reject decisions plus 1,500 samples generated from expert-weighted rules. The synthetic samples' weight automatically **shrinks as real decisions accumulate**.
- **Fraud detection:** the classifier trains on synthetic examples of known scam patterns (spam profiles, review farms, underpricing scams, fake buyers) plus every admin verdict. Each verdict is weighted 25× a synthetic sample, so the model adapts to the platform as admins review accounts.

**"How do you avoid data leakage?"**
When training the ranking model, a freelancer's track record (ratings, hire rate, experience) is computed **only from history before that proposal was sent**. A proposal's own outcome never leaks into its features.

**"Why logistic regression and not a bigger model?"**
With little real data, a simple, well-calibrated model generalises better and is explainable: every coefficient maps to a reason shown to the buyer.

**"Why combine three methods for fraud?"**
- The supervised model catches **known** scam patterns.
- The Isolation Forest catches **unusual** behaviour nobody labelled yet.
- The rules make every flag **explainable** to an admin.

**"What would improve it with more data?"**
- Replace the synthetic priors with real labelled outcomes.
- Use learned weights (e.g. learning-to-rank) for matching.
- Add text embeddings instead of TF-IDF.
- Evaluate with precision/recall on held-out admin labels.

---

## 5. Where things are

| What | Where |
|---|---|
| ML models | `backend/app/ml/` (`matching.py`, `fraud.py`, `proposal_ranking.py`) |
| ML API endpoints | `backend/app/routers/recommendations.py`, `fraud.py`, `reviews.py`, and `GET /proposals/job/{id}/ranked` in `proposals.py` |
| Demo data for the ML features | `backend/seed_ml_demo.py` |
| Buyer ranking & Find talent UI | `frontend/src/pages/buyer/MyProjects.tsx` |
| Job recommendations UI | `frontend/src/pages/freelancer/BrowseJobs.tsx`, `FreelancerDashboard.tsx` |
| Fraud dashboard UI | `frontend/src/pages/admin/FraudDetection.tsx` |
| Interactive API docs | http://localhost:8000/docs (while the backend is running) |
