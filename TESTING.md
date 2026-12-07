# SoulConnect — Testing & Verification Report (SE2204)

This document records the automated unit tests, integration tests, and manual usability/acceptance checks for **SoulConnect**.

---

## 1. Automated Test Suite Summary

Command executed after final edits:
```bash
cd backend
npx jest --runInBand --verbose
```

**Observed Summary:**
- **Test Suites:** `8 passed, 8 total`
- **Tests:** `30 passed, 30 total`
- **Duration:** `4.687 s`
- **Frontend Production Build (`cd frontend && npm run build`):** `vite build` succeeded cleanly in `4.49 s` with 0 errors.

---

## 2. Unit Test Cases (Jest)

| ID | Suite | Test Case | Expected Result | Actual Result (Observed) | Status |
|---|---|---|---|---|---|
| UT-01 | `requireRole.test.js` | Missing `req.user` | Returns `401` JSON error, `next()` not called | Returned `401`, `next()` not called (1 ms) | PASS |
| UT-02 | `requireRole.test.js` | Disallowed role (`student` accessing `counsellor`/`admin`) | Returns `403` Access denied, `next()` not called | Returned `403`, `next()` not called (1 ms) | PASS |
| UT-03 | `requireRole.test.js` | Single allowed role (`student`) | Calls `next()` once | Called `next()` once | PASS |
| UT-04 | `requireRole.test.js` | Multi-role check (`moderator` in `['moderator','admin']`) | Calls `next()` once | Called `next()` once | PASS |
| UT-05 | `assessmentScoring.test.js` | PHQ-9 minimal score `[0,1,0,1,0,0,0,0,0]` | Total `2`, supportive indicative band, never mentions "depression", `shouldEscalate=false` | Total `2`, `"Minimal mood distress indicators"`, `shouldEscalate=false` (1 ms) | PASS |
| UT-06 | `assessmentScoring.test.js` | PHQ-9 item 9 > 0 with low total `[0..0,1]` | `shouldEscalate=true` with item 9 reason | `shouldEscalate=true`, reason mentions item 9 | PASS |
| UT-07 | `assessmentScoring.test.js` | PHQ-9 highest band (`>= 20`) | `bandLevel='severe'`, `shouldEscalate=true` | `totalScore=20`, `bandLevel='severe'`, `shouldEscalate=true` | PASS |
| UT-08 | `assessmentScoring.test.js` | GAD-7 moderate (`10`) vs highest band (`16`) | `10` does not escalate; `16` (`>=15`) sets `shouldEscalate=true` | `10` false; `16` `bandLevel='severe'`, `shouldEscalate=true` (1 ms) | PASS |
| UT-09 | `assessmentScoring.test.js` | Invalid answer array length / out-of-range score | Throws validation error | Threw error as expected (10 ms) | PASS |
| UT-10 | `assessmentScoring.test.js` | `calculateMoodTrend()` on empty array | `entryCount=0`, `averageMood=null`, `direction='insufficient_data'` | Matched expected values (1 ms) | PASS |
| UT-11 | `assessmentScoring.test.js` | `calculateMoodTrend()` 7d vs 30d window + upward direction | Filters 20-day-old entry out of 7d window; detects `'improving'` | 7d `entryCount=4`, `avg=3.3`, `'improving'`; 30d `entryCount=5` | PASS |
| UT-12 | `assessmentScoring.test.js` | AES-256-GCM `encryptText` / `decryptText` | Unique ciphertexts per call (random IV); exact plaintext round-trip | `cipher1 !== cipher2`, decrypted matches plaintext (1 ms) | PASS |
| UT-13 | `bookingService.test.js` | Atomic double-booking check inside `$transaction` | First student succeeds (`id=99`); second gets `409 Conflict` | First succeeded; second threw `{ status: 409 }` (2 ms) | PASS |
| UT-14 | `bookingService.test.js` | Appointment status state machine by role | Counsellor follows `REQUESTED->CONFIRMED->COMPLETED`; student restricted to `CANCELLED`; `CANCELLED` is terminal | All allowed/blocked transitions enforced (10 ms) | PASS |

---

## 3. Integration Test Cases (Supertest + PostgreSQL)

| ID | Suite | Test Case | Expected Result | Actual Result (Observed) | Status |
|---|---|---|---|---|---|
| IT-01 | `auth.test.js` | `POST /api/auth/register` | Creates `student` account, hashes password, returns JWT, `consent: null` | `201 Created`, JWT issued, `passwordHash` omitted (139 ms) | PASS |
| IT-02 | `auth.test.js` | Duplicate email registration | Returns `409 Conflict` | Returned `409` (3 ms) | PASS |
| IT-03 | `auth.test.js` | `POST /api/auth/login` invalid vs valid password | `401` on wrong password; `200` + JWT on valid password | `401` then `200` with token (124 ms) | PASS |
| IT-04 | `auth.test.js` | `GET /api/auth/me` token enforcement | `401` without token; `200` with Bearer token | `401` then `200` with user email (6 ms) | PASS |
| IT-05 | `auth.test.js` | Consent accept + withdraw (`POST /api/consent`, `PATCH /api/consent/withdraw`) | Consent accepted (`share=true`), then withdrawn (`withdrawnAt` set, `share=false`) | `201` then `200` with `withdrawnAt` populated (10 ms) | PASS |
| IT-06 | `assessmentEscalation.test.js` | Assessment blocked without consent | Returns `403` | Returned `403` (8 ms) | PASS |
| IT-07 | `assessmentEscalation.test.js` | Encrypted mood note storage & retrieval | DB `encrypted_note` is ciphertext (`iv:tag:data`); `GET /api/moods` decrypts for owner | DB stored 3-part ciphertext; `GET` returned plaintext (14 ms) | PASS |
| IT-08 | `assessmentEscalation.test.js` | PHQ-9 item 9 > 0 escalation creation | Returns `escalated: true` and writes `OPEN` row in `escalations` | `201`, `escalated: true`, DB `Escalation` created (21 ms) | PASS |
| IT-09 | `bookingFlow.test.js` | Concurrent booking race (`Promise.all` on same slot) + reschedule | One student gets `201`, second gets `409`; only 1 appointment in DB; note encrypted; reschedule frees old slot | Statuses `[201, 409]`, count `1`, old slot freed (94 ms) | PASS |
| IT-10 | `bookingFlow.test.js` | Consented-only counsellor triage | Counsellor sees opted-in student; student with `share=false` excluded | `consentedTriage` included Student 1, excluded Student 2 (42 ms) | PASS |
| IT-11 | `moderationFlow.test.js` | Anonymous post lifecycle + identity hiding | Post starts `PENDING`; hidden until `APPROVE`; real name/email never leaked to other students | `201 PENDING`, `403` student queue, `200` after approve without identity leak (44 ms) | PASS |
| IT-12 | `moderationFlow.test.js` | Support reaction, anonymous comment, and report | Reaction toggles count; comment hides `authorId`; report surfaces in moderation queue | Reactions=1, comment sanitized, report visible in queue (21 ms) | PASS |
| IT-13 | `moderationFlow.test.js` | Crisis-keyword auto-flagging on post | Post with `"want to die"` gets `ESCALATED` and creates `OPEN` `Escalation` | `autoEscalated=true`, status `ESCALATED`, DB `Escalation` created (13 ms) | PASS |
| IT-14 | `resourcesAdmin.test.js` | Student blocked (`403`) on Admin CRUD; Admin creates resource | Student `403`, Admin `201` | `403` then `201` (15 ms) | PASS |
| IT-15 | `resourcesAdmin.test.js` | Resource search, filter, save, and single helpful vote | Query + category filter returns match; duplicate helpful vote does not double-count | `isSaved=true`, `helpfulCount=1` on both calls (81 ms) | PASS |
| IT-16 | `resourcesAdmin.test.js` | Anonymised Admin Overview, user update, and `audit_logs` | Overview omits student mood notes/emails; user deactivated; `ADMIN_UPDATED_USER` logged | Overview clean, `isActive=false`, audit log present (102 ms) | PASS |

---

## 4. Manual Usability & Functional Verification Checklist

| ID | Scenario | Expected Behaviour |
|---|---|---|
| UAT-01 | Mobile responsiveness (`375px` viewport) | Left sidebar collapses to bottom navigation bar; cards stack cleanly without horizontal overflow. |
| UAT-02 | Consent withdrawal flow | Clicking **Withdraw Consent** in `/settings` blocks `/assessment` until consent is re-accepted and removes student from counsellor triage. |
| UAT-03 | Crisis Panel availability | Coral **Need help now?** button opens Sri Lankan helplines (`011 269 2909`, `1333`, `1926`), 4-4-6 breathing tip, and **Alert campus support**. |
| UAT-04 | Seeded demo verification | Running `npm run prisma:seed` populates 1 admin, 2 counsellors, 1 moderator, 8 students, 30-day mood chart, slots, appointments, posts, and 15 resources. |
