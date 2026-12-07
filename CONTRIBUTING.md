# Contributing to SoulConnect (Six-Member Git Workflow)

Welcome to the **SoulConnect** SE2204 team repository. Follow this workflow so all six members can work smoothly without overwriting one another's work.

---

## 1. Initial Setup for Each Member
```powershell
git clone https://github.com/theekshana-sudesh/Soul_Connect-web.git
cd Soul_Connect-web
```
Follow the local `.env` and database setup steps in [README.md](./README.md). **Never commit `.env` or any real secrets.**

---

## 2. Create Your Assigned Branch
Always branch from an up-to-date `main`:
```powershell
git checkout main
git pull origin main
git checkout -b feat/your-name-module
```

Assigned member branches:
- `feat/chirath-auth-security`
- `feat/sajana-mood-assessment`
- `feat/chathum-booking-triage`
- `feat/thuwan-peer-moderation`
- `feat/jude-resources-team-ui`
- `feat/theekshana-admin-qa-deploy`

---

## 3. Commit Rules
Use clear, descriptive commit messages:
```text
<type>(<scope>): <short imperative summary>
```
Examples:
- `feat(team): add responsive TeamPage at /team`
- `fix(booking): clarify empty-slot message on mobile`
- `test(moderation): verify author identity stripping`

---

## 4. Before Opening a Pull Request
1. Sync with latest `main` and resolve any conflicts locally:
   ```powershell
   git fetch origin
   git merge origin/main
   ```
2. Run all backend tests and frontend build checks:
   ```powershell
   cd backend
   npm test
   cd ../frontend
   npm run build
   ```
3. Verify `git status` shows **no `.env` files** or `node_modules`.
4. Push your branch and open a Pull Request on GitHub targeting `main` (complete the checklist in `.github/pull_request_template.md`).
5. Wait for at least **1 peer review approval** before merging.

---

## 5. Rules to Prevent Conflicts & Regressions
- Only modify files inside your assigned module ownership (see [TEAM_PLAN.md](./TEAM_PLAN.md)).
- Coordinate in the team group before editing shared files (`backend/src/app.js`, `frontend/src/App.jsx`, `Sidebar.jsx`, `backend/prisma/schema.prisma`).
- Never use `git push --force` on `main`.
- Never remove existing features, privacy checks, or non-diagnostic disclaimers.
