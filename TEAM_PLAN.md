# SoulConnect — Six-Member Team Development Plan (SE2204)

**Project Location:** `SoulConnect` (`https://github.com/theekshana-sudesh/Soul_Connect-web.git`)  
**Module:** SE2204 — Software Project Management  
**Last Updated:** 2026-12-07

---

## 1. Project Overview & Current Status

**SoulConnect** is a private, stigma-free mental health and wellbeing support prototype built for university students in Sri Lanka. It supports and signposts to human counsellors and local helplines—it **never diagnoses** medical conditions or replaces professional care.

### Verified Baseline Status (Phases 0–6 Complete)
- **Database (`backend/prisma/schema.prisma`):** 15 PostgreSQL tables migrated (`20261207153905_init`) and seeded with 100% fictional demo data (`backend/prisma/seed.js`).
- **Backend API (`backend/src/`):** Express REST API with `helmet`, `cors` whitelist, `express-rate-limit`, Zod validation, `bcryptjs`, JWT authentication, `requireRole` RBAC middleware, AES-256-GCM encryption for mood notes & appointment reasons, double-booking-safe transactions, crisis-keyword auto-flagging, and `audit_logs`.
- **Frontend (`frontend/src/`):** React 19 + Vite + React Router + Tailwind CSS + Recharts UI aligned with the 11 UI design prototypes in `design/`, featuring a responsive left sidebar / mobile bottom nav and persistent `"Need help now?"` Crisis Panel.
- **Automated Verification:** `8` Jest + Supertest suites (`30` tests) passing (`npm test`) and clean production build (`vite build`).

---

## 2. Recommended Collaboration Approach

**Selected Option:** **Option A (In-App Team Details Display at `/team`) + Real GitHub Collaboration**

### Why This Approach Fits SoulConnect
1. **Domain Integrity:** SoulConnect is a student wellbeing platform, not a software issue tracker. Adding internal developer accounts or sprint-task tables (Option B / heavy Option C) inside a mental-health database would blur system boundaries and introduce unnecessary complexity.
2. **Zero Schema & Migration Risk:** The 15-table PostgreSQL schema is already migrated and verified. Option A requires **no new database tables or migrations** and **no extra RBAC permissions**.
3. **Clear Academic & Viva Attribution:** A calm, read-only **Project Team** screen (`/team`) integrated into the landing footer and logged-in sidebar footer presents all six members, registration numbers, and module ownership cleanly.
4. **Authentic Engineering Workflow:** Actual collaboration happens through **GitHub branches, Pull Requests, code reviews, Issues, and automated test gates** rather than inside the product UI.

---

## 3. Six-Member Responsibility Allocation

| # | Member | Registration No. | Team Role | Owned Modules & Files | Shared Dependencies |
|---|---|---|---|---|---|
| **1** | **Chirath Gajanayake** | `OTH/IT/IT_IFLS_001/B004/0054` | **Team Lead, Security & Auth/Consent Lead** | `backend/src/app.js`, `middleware/` (`auth.js`, `requireRole.js`, `validate.js`), `routes/auth.routes.js`, `routes/consent.routes.js`, `utils/auditLogger.js`, `AuthContext.jsx`, `ProtectedRoute.jsx`, `LandingAuthPage.jsx`, `ConsentPage.jsx`, `SettingsPrivacyPage.jsx`, `requireRole.test.js`, `auth.test.js` | Coordinates `app.js`, `App.jsx`, branch protection, and PR merges to `main`. |
| **2** | **Sajana Ridmal** | `OTH/IT/IT_IFLS_001/B004/0006` | **Mood Tracking, Self-Assessment & Encryption Lead** | `utils/crypto.js`, `services/assessmentScoring.js`, `routes/mood.routes.js`, `routes/assessment.routes.js`, `MoodPicker.jsx`, `StudentDashboard.jsx`, `SelfAssessmentPage.jsx`, `ResultsTrendsPage.jsx`, `assessmentScoring.test.js`, `assessmentEscalation.test.js` | Uses `AuthContext` consent state and triggers `CrisisContext` on escalation. |
| **3** | **Chathum Pameed** | `OTH/IT/IT_IFLS_001/B004/0045` | **Counsellor Booking, Scheduling & Triage Lead** | `services/bookingService.js`, `routes/booking.routes.js`, `BookAppointmentPage.jsx`, `CounsellorDashboard.jsx`, `bookingService.test.js`, `bookingFlow.test.js` | Uses `crypto.js` (Member 2) and `consents` / `escalations` (Members 1 & 2). |
| **4** | **Thuwan Anas** | `OTH/IT/IT_IFLS_001/B004/0047` | **Peer Support Community & Moderation Lead** | `utils/aliasGenerator.js`, `services/crisisKeywords.js`, `routes/community.routes.js`, `CommunityPage.jsx`, Moderation Queue tab in `AdminModerationPage.jsx`, `moderationFlow.test.js` | Shares `AdminModerationPage.jsx` tab shell with Member 6; uses `CrisisContext`. |
| **5** | **Jude Shehan** | `OTH/IT/IT_IFLS_001/B004/0052` | **Resource Library, Crisis Panel, Team UI & UX Lead** | `routes/resource.routes.js`, `routes/crisis.routes.js`, `ResourceLibraryPage.jsx`, `CrisisContext.jsx`, `CrisisButton.jsx`, `CrisisPanel.jsx`, `AppLayout.jsx`, `Sidebar.jsx`, `TopBar.jsx`, `Card.jsx`, `TeamPage.jsx` | Maintains shared layout shell (`AppLayout`, `Sidebar`, `TopBar`) used by all roles. |
| **6** | **Theekshana Sudeshika** | `OTH/IT/IT_IFLS_001/B004/0056` | **Database, Admin Governance, QA & Deployment Lead** | `schema.prisma`, `migrations/`, `seed.js`, `routes/admin.routes.js`, Overview/Users/Resources/Audit tabs in `AdminModerationPage.jsx`, `resourcesAdmin.test.js`, `README.md`, `TESTING.md`, `REQUIREMENTS_TRACE.md`, `TEAM_PLAN.md`, `vercel.json` | Coordinates schema stability, seed data, regression testing, and Neon/Render/Vercel deployment. |

---

## 4. Detailed Individual Tasks & Deliverables

### 1. Chirath Gajanayake (`OTH/IT/IT_IFLS_001/B004/0054`)
- **Tasks:** Audit JWT expiry, `helmet`, `CORS_ORIGIN`, and `express-rate-limit`; confirm consent withdrawal immediately blocks assessments and counsellor triage; enforce GitHub PR reviews and branch coordination.
- **Deliverables:** Passing `requireRole.test.js` & `auth.test.js`, `.github/pull_request_template.md`, `CONTRIBUTING.md`, reviewed merges into `main`.

### 2. Sajana Ridmal (`OTH/IT/IT_IFLS_001/B004/0006`)
- **Tasks:** Audit AES-256-GCM encryption on mood notes; verify non-diagnostic indicative wording in PHQ-9/GAD-7; verify 7/30/90-day Recharts edge cases (empty state, single check-in, mobile layout); test PHQ-9 item 9 and highest-band escalations.
- **Deliverables:** Passing `assessmentScoring.test.js` & `assessmentEscalation.test.js`, verified Results & Mood Trends UI polish.

### 3. Chathum Pameed (`OTH/IT/IT_IFLS_001/B004/0045`)
- **Tasks:** Verify concurrent double-booking prevention (`Promise.all` race + `@unique slot_id`); test slot creation, deletion, reschedule, and status transitions; confirm Counsellor Triage hides non-consented students and logs sensitive reads in `audit_logs`.
- **Deliverables:** Passing `bookingService.test.js` & `bookingFlow.test.js`, hardened `BookAppointmentPage.jsx` & `CounsellorDashboard.jsx`.

### 4. Thuwan Anas (`OTH/IT/IT_IFLS_001/B004/0047`)
- **Tasks:** Audit `sanitizePost` and `sanitizeComment` so real student names/emails/IDs never leak to peers; verify crisis-keyword auto-escalation; test Support reactions, anonymous comments, reporting, and Moderator Queue decisions.
- **Deliverables:** Passing `moderationFlow.test.js`, verified Community & Moderator Queue UI states.

### 5. Jude Shehan (`OTH/IT/IT_IFLS_001/B004/0052`)
- **Tasks:** Build and maintain `TeamPage.jsx` (`/team`) with member names, registration numbers, and module ownership; verify Resource Library search/filters/Save/Helpful flow; audit WCAG AA contrast, mobile bottom navigation, and `CrisisPanel` accessibility across all screens.
- **Deliverables:** `TeamPage.jsx` + `/team` route, verified `ResourceLibraryPage.jsx`, responsive & accessibility sign-off.

### 6. Theekshana Sudeshika (`OTH/IT/IT_IFLS_001/B004/0056`)
- **Tasks:** Maintain idempotent fictional demo `seed.js`; verify Admin Overview exposes anonymised aggregates only and `audit_logs` records sensitive actions; run full regression (`npm test` + `vite build`) and coordinate Neon + Render + Vercel deployment.
- **Deliverables:** Passing `resourcesAdmin.test.js` + full 30-test suite, updated `TESTING.md`, `REQUIREMENTS_TRACE.md`, `README.md`, and live deployment setup.

---

## 5. Git Collaboration Workflow

1. **Branching Model:**
   - `main` is the stable, deployable branch. Direct pushes by individual members are avoided after the initial push.
   - Each member works on an isolated branch:
     - `feat/chirath-auth-security`
     - `feat/sajana-mood-assessment`
     - `feat/chathum-booking-triage`
     - `feat/thuwan-peer-moderation`
     - `feat/jude-resources-team-ui`
     - `feat/theekshana-admin-qa-deploy`
2. **Commit Convention:** `<type>(<scope>): <short imperative summary>` (e.g., `feat(team): add responsive TeamPage at /team`).
3. **Pull Requests & Peer Review:** Every change merges via Pull Request using `.github/pull_request_template.md` with at least **1 peer approval** before merging.
4. **Conflict Prevention:**
   - Members edit only files in their owned subsystem.
   - Edits to shared files (`app.js`, `App.jsx`, `Sidebar.jsx`, `schema.prisma`) must be announced to the team first.
   - Before opening a PR, run `git fetch origin && git rebase origin/main` (or `git merge origin/main`) to resolve conflicts locally.
5. **Mandatory Pre-Merge Checks:**
   - `cd backend && npm test` (all 8 suites / 30 tests pass)
   - `cd frontend && npm run build` (0 Vite errors)
   - Confirm `.env` files are never staged (`git status`).

---

## 6. Development Sequence & Integration Strategy

1. **Step 1 — Baseline Push & Governance Files (Members 1 & 6):** Push `main` to GitHub, add `TEAM_PLAN.md`, `CONTRIBUTING.md`, and `.github/pull_request_template.md`.
2. **Step 2 — Team Attribution Page (Member 5):** Implement `TeamPage.jsx` at `/team`, link from Landing footer & Sidebar, verify build, and merge via PR.
3. **Step 3 — Parallel Hardening & QA Passes (Members 1–4):** Each member runs their module audit, edge-case checks, and UI polish on their feature branch and merges sequentially via PRs.
4. **Step 4 — Final Integration, UAT & Deployment (Member 6 + Full Team):** Reseed demo DB (`npm run prisma:seed`), execute full test suite + manual UAT checklist (`TESTING.md`), and deploy PostgreSQL (Neon), Backend (Render), and Frontend (Vercel).

---

## 7. Testing & Quality Assurance Responsibilities

| Area | Primary Owner | Automated Verification |
|---|---|---|
| Auth, RBAC & Consent | Chirath Gajanayake | `requireRole.test.js`, `auth.test.js` |
| Scoring, Trends, AES-256 & Escalation | Sajana Ridmal | `assessmentScoring.test.js`, `assessmentEscalation.test.js` |
| Booking Concurrency & Triage | Chathum Pameed | `bookingService.test.js`, `bookingFlow.test.js` |
| Anonymity & Moderation Flow | Thuwan Anas | `moderationFlow.test.js` |
| UI, Resources & Crisis Panel | Jude Shehan | `vite build` + mobile/WCAG UAT checks |
| Admin Aggregates, Audit & Regression | Theekshana Sudeshika | `resourcesAdmin.test.js` + full `npm test` + `TESTING.md` |

---

## 8. Weekly Progress Reporting & Communication Process

- **Weekly Sync (15 mins):** Every Sunday evening, all 6 members review merged PRs, upcoming tasks, and blockers.
- **Written Weekly Status Note (Shared in Team Chat / GitHub Issue):**
  - *Done this week:* Merged PRs & verified test cases.
  - *Next week:* Target branch & deliverables.
  - *Blockers / Shared File Needs:* Any coordination needed on `app.js`, `App.jsx`, or `schema.prisma`.
- **Change Control:** Any feature outside the agreed SE2204 scope (e.g., Flutter app, push notifications, AI detection, video calling, multi-language, gamification) must be logged as a formal **Change Request** rather than coded ad hoc.
