# SoulConnect — Mental Health & Wellbeing Support System

> **Safety Notice:** SoulConnect is a supportive university wellbeing prototype for Sri Lankan students (SE2204). It supports and signposts to human counsellors and helplines—it **never diagnoses** medical conditions or replaces professional clinical care.

---

## Key Features
1. **Self-Assessment & Mood Tracking:** Daily 1–5 mood check-ins with AES-256-GCM encrypted notes, step-by-step PHQ-9 & GAD-7 reflections, supportive indicative bands, 7/30/90-day Recharts trend charts, tailored recommendations, and automatic crisis escalation (PHQ-9 item 9 > 0 or highest distress band).
2. **Confidential Counsellor Booking:** Counsellors manage 45-minute availability slots; students browse profiles, book free slots with AES-256 encrypted notes, and cancel or reschedule. Protected against double-booking via PostgreSQL transactions + unique constraints. Counsellor triage strictly displays **only** consented student summaries.
3. **Moderated Peer Support Community:** Students post with an optional generated calm alias (e.g., *Calm Otter 24*) so real identities stay hidden from peers. Posts start as `PENDING` until reviewed by a moderator, support reactions/comments/reports, and auto-flag crisis keywords for urgent human review.
4. **Curated Resource Library:** Searchable and filterable articles, breathing exercises, and Sri Lankan helplines (`1926`, `1333`, `011 269 2909`) with favourites, helpful ratings, and Admin CRUD.
5. **Role-Based Dashboards & Governance:** Dedicated views for `student`, `counsellor`, `moderator`, and `admin` (anonymised aggregate statistics only + `audit_logs`), plus plain-language consent with instant withdrawal and a persistent **"Need help now?"** Crisis Panel.

---

## Tech Stack
- **Frontend:** React 19 (Vite), React Router, Axios, Tailwind CSS, Recharts, Lucide Icons
- **Backend:** Node.js, Express REST API, Zod validation, `helmet`, `cors`, `express-rate-limit`, `bcryptjs`, `jsonwebtoken`, Node `crypto` (AES-256-GCM)
- **Database:** PostgreSQL + Prisma ORM (`15` tables)
- **Testing:** Jest + Supertest

---

## Folder Structure
```text
SoulConnect/
├── backend/              # Express API, Prisma schema/migrations/seed, Jest & Supertest suites
├── frontend/             # React Vite app, Tailwind theme, Recharts dashboards
├── design/               # Responsive HTML UI design prototypes (01-11)
├── README.md
├── TEAM_PLAN.md          # Six-member responsibility allocation & Git collaboration workflow
├── CONTRIBUTING.md       # Branching, commit, PR, and review rules
├── TESTING.md
└── REQUIREMENTS_TRACE.md
```

---

## Six-Member Project Team (SE2204)

| Member | Registration No. | Responsibility Area |
|---|---|---|
| **Chirath Gajanayake** | `OTH/IT/IT_IFLS_001/B004/0054` | Team Lead, Security, Auth & Consent |
| **Sajana Ridmal** | `OTH/IT/IT_IFLS_001/B004/0006` | Mood Tracking, Self-Assessment & Encryption |
| **Chathum Pameed** | `OTH/IT/IT_IFLS_001/B004/0045` | Counsellor Booking, Scheduling & Triage |
| **Thuwan Anas** | `OTH/IT/IT_IFLS_001/B004/0047` | Peer Support Community & Moderation |
| **Jude Shehan** | `OTH/IT/IT_IFLS_001/B004/0052` | Resource Library, Crisis Panel & UI/UX |
| **Theekshana Sudeshika** | `OTH/IT/IT_IFLS_001/B004/0056` | Database, Admin Governance, QA & Deployment |

See [TEAM_PLAN.md](./TEAM_PLAN.md) and [CONTRIBUTING.md](./CONTRIBUTING.md) for branch rules, PR reviews, and weekly coordination.

---

## Local Setup Instructions

### 1. Prerequisites
- Node.js 18+ (tested on v26.14.0)
- PostgreSQL 14+ (local PostgreSQL or a free [Neon](https://neon.tech) database)

### 2. Backend Setup
```powershell
cd backend
npm install
copy .env.example .env
```
Edit `backend/.env` and set your PostgreSQL `DATABASE_URL`, `JWT_SECRET`, and 64-character hex `ENCRYPTION_KEY`. Then run migrations and seed fictional demo data:
```powershell
npx prisma migrate dev
npm run prisma:seed
npm run dev
```
Backend runs at `http://localhost:5000` (`GET /api/health`).

### 3. Frontend Setup
```powershell
cd frontend
npm install
copy .env.example .env
npm run dev
```
Frontend runs at `http://localhost:5173`.

### 4. Run Automated Tests
```powershell
cd backend
npm test
```

---

## Demo Logins (100% Fictional Seed Data)

| Role | Name | Email | Password |
|---|---|---|---|
| **Student** | Kavindi Jayasinghe | `kavindi.stu@soulconnect.lk` | `StudentPass123!` |
| **Counsellor** | Dr. Nimali Perera | `nimali.counsellor@soulconnect.lk` | `CounsellorPass123!` |
| **Moderator** | Kasun Bandara | `kasun.mod@soulconnect.lk` | `ModeratorPass123!` |
| **Admin** | Ashan Mendis | `admin@soulconnect.lk` | `AdminPass123!` |

---

## API Reference

| Group | Method & Path | Access | Purpose |
|---|---|---|---|
| **Health** | `GET /api/health` | Public | Server & PostgreSQL health check |
| **Auth** | `POST /api/auth/register` | Public | Register a new `student` account |
| | `POST /api/auth/login` | Public | Sign in and receive JWT + consent status |
| | `POST /api/auth/logout` | Auth | Audit-logged sign-out |
| | `GET /api/auth/me` | Auth | Restore current user & consent |
| **Consent** | `GET /api/consent` | Auth | Fetch latest consent record |
| | `POST /api/consent` | Auth | Accept consent & counsellor-sharing preference |
| | `PATCH /api/consent/withdraw` | Auth | Withdraw consent & turn off counsellor sharing |
| **Mood & Assessment** | `POST /api/moods` | `student` | Log 1–5 mood + AES-256 encrypted note |
| | `GET /api/moods?days=7\|30\|90` | `student` | Own mood entries + calculated trend |
| | `GET /api/assessments/questions` | Auth | PHQ-9 & GAD-7 items |
| | `POST /api/assessments` | `student` | Submit check-in (requires consent; auto-escalates high risk) |
| | `GET /api/assessments/me` | `student` | History, indicative bands & recommendations |
| **Booking & Triage** | `GET /api/counsellors` | Auth | Counsellors + open future slots |
| | `GET /api/slots/me`, `POST /api/slots`, `DELETE /api/slots/:id` | `counsellor` | Manage availability slots |
| | `POST /api/appointments` | `student` | Transactionally book slot + encrypted note |
| | `GET /api/appointments/me` | `student`, `counsellor` | My Appointments / Schedule + reminder |
| | `PATCH /api/appointments/:id/status` | `student`, `counsellor` | Confirm / Complete / Cancel |
| | `PATCH /api/appointments/:id/reschedule` | `student` | Atomically move to new free slot |
| | `GET /api/counsellor/triage` | `counsellor` | Consented-only triage + open escalations |
| | `PATCH /api/escalations/:id` | `counsellor`, `moderator`, `admin` | Acknowledge / Resolve escalation |
| **Community** | `GET /api/posts` | Auth | Approved feed + own pending/flagged posts |
| | `POST /api/posts` | `student` | Submit post (auto-flags crisis keywords) |
| | `POST /api/posts/:id/react` | `student` | Toggle Support reaction |
| | `POST /api/posts/:id/comments` | `student` | Add comment (supports anonymity) |
| | `POST /api/posts/:id/report` | `student` | Report post for review |
| | `GET /api/moderation/queue`, `PATCH /api/moderation/posts/:id` | `moderator`, `admin` | Approve / Reject / Escalate posts |
| **Resources** | `GET /api/resources?q=&category=&savedOnly=` | Auth | Search & filter curated resources |
| | `GET /api/resources/:id` | Auth | Resource detail |
| | `POST /api/resources/:id/save`, `POST /api/resources/:id/helpful` | Auth | Save favourite / mark helpful |
| | `POST/PATCH/DELETE /api/resources` | `admin` | Admin resource CRUD |
| **Crisis & Admin** | `POST /api/crisis/alert` | `student` | Trigger manual campus support alert |
| | `GET /api/admin/overview` | `admin` | Anonymised aggregate stats only |
| | `GET /api/admin/users`, `PATCH /api/admin/users/:id` | `admin` | Activate/deactivate & role updates |
| | `GET /api/admin/audit-logs` | `admin` | Security audit log viewer |

---

## Step-by-Step Deployment Guide

### Recommended Free All-in-One Hosting: Neon + Vercel (No Render Needed)

Your repository includes a root [vercel.json](./vercel.json) and serverless wrapper ([api/index.js](./api/index.js)) so **both** the React frontend and Express API deploy together in **one free Vercel project** connected to **Neon**:

1. **Database on Neon:** Link or copy your Neon pooled `DATABASE_URL`, run `npx prisma migrate deploy`, and optionally seed demo data with `npm run prisma:seed`.
2. **Import Repo in Vercel:**
   - Go to [vercel.com](https://vercel.com) -> **Add New Project** -> import `theekshana-sudesh/Soul_Connect-web`.
   - Leave **Root Directory** as `./` (repository root—do **not** set it to `frontend`).
3. **Add Environment Variables in Vercel:**
   - `DATABASE_URL` = *(your Neon PostgreSQL connection string)*
   - `JWT_SECRET` = *(a strong 32+ character random secret)*
   - `ENCRYPTION_KEY` = *(a 64-character hex key, e.g. generated with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`) *
4. **Deploy!** Frontend serves from `/` and API routes automatically run at `/api/*` on the same domain (no CORS issues or cold-sleep delays).

---

### Alternative Split Hosting: Neon + Render + Vercel

### Step 1: Push Project to GitHub
```powershell
cd C:\Users\LENOVO\Documents\GitHub\SoulConnect
git remote add origin https://github.com/<YOUR_USERNAME>/SoulConnect.git
git branch -M main
git push -u origin main
```

### Step 2: Create PostgreSQL Database on Neon
1. Sign up at [neon.tech](https://neon.tech) and create a new project (e.g., `soulconnect-db`).
2. Copy the **Connection String** (`postgresql://...?sslmode=require`).

### Step 3: Deploy Backend on Render
1. Go to [render.com](https://render.com) -> **New +** -> **Web Service** -> connect your GitHub `SoulConnect` repository.
2. Configure settings:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install && npx prisma generate && npx prisma migrate deploy`
   - **Start Command:** `npm start`
3. Add **Environment Variables**:
   - `DATABASE_URL` = *(your Neon connection string)*
   - `JWT_SECRET` = *(generate a strong 32+ character random secret)*
   - `ENCRYPTION_KEY` = *(generate a 64-character hex string, e.g. `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)*
   - `CORS_ORIGIN` = `http://localhost:5173` *(update with your Vercel URL right after Step 4)*
4. Deploy and verify `https://<your-render-app>.onrender.com/api/health` returns `{"status":"ok","database":"connected"}`.
5. *(Optional demo seed on Neon)* From your local `backend/` folder with Neon's `DATABASE_URL` set temporarily, or Render Shell, run:
   ```bash
   npm run prisma:seed
   ```

### Step 4: Deploy Frontend on Vercel
1. Go to [vercel.com](https://vercel.com) -> **Add New Project** -> import the same `SoulConnect` GitHub repository.
2. Configure settings:
   - **Framework Preset:** `Vite`
   - **Root Directory:** `frontend`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add **Environment Variable**:
   - `VITE_API_URL` = `https://<your-render-app>.onrender.com/api`
4. Deploy! (`frontend/vercel.json` is already included so deep-links like `/student` or `/appointments` work on refresh.)

### Step 5: Connect CORS on Render
1. Copy your live Vercel URL (e.g., `https://soulconnect-web.vercel.app`).
2. In Render -> **Environment** -> update `CORS_ORIGIN` to:
   `https://soulconnect-web.vercel.app` (or comma-separated `https://soulconnect-web.vercel.app,http://localhost:5173`).
3. Save & let Render redeploy once. Open your live Vercel URL and log in with any of the 4 demo accounts above!
