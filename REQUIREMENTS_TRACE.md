# SoulConnect — Requirements Traceability Matrix (SE2204)

This matrix maps every implemented feature, database table, API endpoint, UI screen, and test suite in **SoulConnect** back to the seven module project objectives.

---

## Objective-to-Implementation Mapping

| Objective | Requirement Summary | Backend / Database Implementation | Frontend Screens & Components | Verification / Evidence |
|---|---|---|---|---|
| **1. Analyse support gaps** | Provide a stigma-free, non-diagnostic first point of contact tailored for Sri Lankan university students (exam stress, hostel sleep, local helplines, anonymous peer support). | `resources` (15 curated local guides & Sri Lankan helplines `1926`, `1333`, `011 269 2909`), `posts` with calm aliases (`aliasGenerator.js`), non-diagnostic indicative bands in `assessmentScoring.js`. | `LandingAuthPage.jsx`, `CrisisPanel.jsx`, `ResourceLibraryPage.jsx`, `CommunityPage.jsx`. | `README.md` safety rules, `seed.js` local demo dataset, `assessmentScoring.test.js` (UT-05). |
| **2. Secure architecture with role-based access** | Protect sensitive student mental health data using encryption, RBAC, consent control, and audit logging. | `helmet`, `cors` whitelist, `express-rate-limit`, `zod` validation (`validate.js`), `bcryptjs`, JWT (`auth.js`), `requireRole.js`, AES-256-GCM (`crypto.js` for `mood_entries.encrypted_note` & `appointments.encrypted_reason`), `consents` withdrawal (`consent.routes.js`), `audit_logs` (`auditLogger.js`), anonymised `GET /api/admin/overview`. | `ProtectedRoute.jsx`, `ConsentPage.jsx`, `SettingsPrivacyPage.jsx`, `TopBar.jsx` (privacy lock), `AdminModerationPage.jsx`. | `requireRole.test.js` (UT-01..04), `auth.test.js` (IT-01..05), `resourcesAdmin.test.js` (IT-14, IT-16). |
| **3. Self-assessment & mood tracking** | Daily 1–5 mood check-in with optional encrypted note, PHQ-9 / GAD-7 questionnaires, indicative-band results, 7/30/90-day trends, recommendations, and automatic crisis escalation. | `mood_entries`, `assessments`, `escalations`; `assessmentScoring.js` (`scoreAssessment`, `calculateMoodTrend`, `buildRecommendedGuidance`); `mood.routes.js`, `assessment.routes.js` (blocks unconsented submissions; escalates when PHQ-9 item 9 > 0 or highest band). | `MoodPicker.jsx`, `StudentDashboard.jsx` (7-day Recharts chart), `SelfAssessmentPage.jsx`, `ResultsTrendsPage.jsx` (7/30/90-day chart, high-risk banner, `"This is not a diagnosis."`), `CrisisPanel.jsx`. | `assessmentScoring.test.js` (UT-05..12), `assessmentEscalation.test.js` (IT-06..08). |
| **4. Confidential booking** | Counsellor availability management, student booking with encrypted notes, double-booking prevention, cancel/reschedule, status flow, dashboard reminders, and consented-only triage. | `counsellor_profiles`, `availability_slots`, `appointments` (`@unique slot_id`), `bookingService.js` (`$transaction` + atomic `updateMany`), `booking.routes.js` (`GET /api/counsellor/triage` filtering strictly on active opted-in `consents`). | `BookAppointmentPage.jsx` (counsellor cards, slot chips, encrypted note, My Appointments tab), `StudentDashboard.jsx` (Upcoming Reminder card), `CounsellorDashboard.jsx` (schedule, decrypted note viewer, consented triage, slot manager). | `bookingService.test.js` (UT-13, UT-14), `bookingFlow.test.js` (IT-09, IT-10). |
| **5. Moderated peer support with anonymity** | Optional anonymous posting (`Calm Otter` aliases), moderator approval workflow, reactions, comments, reporting, and crisis-keyword auto-flagging without exposing student identities. | `posts`, `comments`, `reactions`, `post_reports`; `crisisKeywords.js`; `community.routes.js` (`sanitizePost` & `sanitizeComment` stripping `authorId` and personal fields; `PENDING` queue; `ESCALATED` auto-flag + `Escalation` record). | `CommunityPage.jsx` ("Post anonymously" toggle, "Pending review" chip, Support reactions, comments, Report form), `AdminModerationPage.jsx` (Moderation Queue tab). | `moderationFlow.test.js` (IT-11..13). |
| **6. Curated resource library** | Searchable/filterable articles, exercises, and helplines; student favourites and helpful ratings; admin CRUD. | `resources`, `saved_resources`; `resource.routes.js` (search `q`, `category`, `savedOnly`, transactional single-vote `helpful`, Admin CRUD with `audit_logs`). | `ResourceLibraryPage.jsx` (search bar, filter chips, Save bookmark, detail view, Helpful rating, Sri Lanka Helplines panel), `AdminModerationPage.jsx` (Resources CRUD tab). | `resourcesAdmin.test.js` (IT-14, IT-15). |
| **7. Evaluation through usability testing plus risk, quality & change management** | Verified quality via unit/integration tests, clear traceability, clean Git commit history per phase, strict scope control (no out-of-scope features), and usability/deployment readiness. | Modular Git commits (`phase-0` through `phase-6`), fictional `seed.js`, `TESTING.md`, `REQUIREMENTS_TRACE.md`, `README.md`, `vercel.json` + `.env.example` deployment setup. | Calm Stitch-aligned design (`#4FB3A5`, `#8E8CD8`, `#FAF8F5`, 16px corners), mobile bottom nav bar, loading/empty/error states on all screens. | 8/8 Jest & Supertest suites (30/30 tests passing), `vite build` clean, `TESTING.md` manual UAT checklist. |

---

## Out-of-Scope Control Log (Change Management Guardrail)

The following items were explicitly excluded from this prototype to protect scope, timeline, and academic focus:
- Native Flutter mobile app
- Firebase push notifications
- Automated AI diagnosis / detection
- Live video counselling
- Multi-language UI translation
- Gamification / streaks / badges

Any future addition of these items should be logged as a formal **Change Request (CR)** in the SE2204 project documentation.
