// Option A: Calm, read-only Project Team & Module Ownership page (/team).
// Displays all six SE2204 group members, registration numbers, and assigned subsystems
// without disrupting any student wellbeing workflows or adding extra DB tables.

import { Link } from 'react-router-dom';
import { Sparkles, Users, ArrowLeft, ShieldCheck } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import Card from '../components/ui/Card';
import CrisisButton from '../components/crisis/CrisisButton';
import { useAuth, getHomePathForRole } from '../context/AuthContext';

const TEAM_MEMBERS = [
  {
    name: 'Chirath Gajanayake',
    regNo: 'OTH/IT/IT_IFLS_001/B004/0054',
    role: 'Team Lead, Security & Auth/Consent Lead',
    modules: 'JWT auth, RBAC middleware, Zod validation, Consent lifecycle, Audit logger',
    badgeClass: 'bg-teal-tint text-teal-deep',
  },
  {
    name: 'Sajana Ridmal',
    regNo: 'OTH/IT/IT_IFLS_001/B004/0006',
    role: 'Mood Tracking, Self-Assessment & Encryption Lead',
    modules: 'AES-256-GCM encryption, PHQ-9/GAD-7 scoring, 7/30/90-day Recharts trends, Escalations',
    badgeClass: 'bg-lavender-tint text-lavender-deep',
  },
  {
    name: 'Chathum Pameed',
    regNo: 'OTH/IT/IT_IFLS_001/B004/0045',
    role: 'Counsellor Booking, Scheduling & Triage Lead',
    modules: 'Transactional slot booking, Double-booking prevention, Counsellor schedule & consented triage',
    badgeClass: 'bg-teal-tint text-teal-deep',
  },
  {
    name: 'Thuwan Anas',
    regNo: 'OTH/IT/IT_IFLS_001/B004/0047',
    role: 'Peer Support Community & Moderation Lead',
    modules: 'Anonymous alias generator, Moderation queue, Reactions/reports, Crisis-keyword auto-flag',
    badgeClass: 'bg-lavender-tint text-lavender-deep',
  },
  {
    name: 'Jude Shehan',
    regNo: 'OTH/IT/IT_IFLS_001/B004/0052',
    role: 'Resource Library, Crisis Panel & UI/UX Lead',
    modules: 'Curated resources, Favourites/helpful ratings, Crisis support panel, Shared layout & Team UI',
    badgeClass: 'bg-alert-amber-tint text-[#291800]',
  },
  {
    name: 'Theekshana Sudeshika',
    regNo: 'OTH/IT/IT_IFLS_001/B004/0056',
    role: 'Database, Admin Governance, QA & Deployment Lead',
    modules: '15-table Prisma schema, Fictional seed script, Anonymised Admin overview, Testing & Deploy',
    badgeClass: 'bg-teal-tint text-teal-deep',
  },
];

function TeamContent({ homePath, isLoggedIn }) {
  return (
    <div className="max-w-5xl mx-auto flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-lavender-tint text-[#130D58] text-xs font-bold mb-2">
            <Users className="w-3.5 h-3.5" />
            SE2204 &bull; Software Project Management
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-on-surface">
            SoulConnect Project Team
          </h1>
          <p className="text-sm text-on-surface-muted mt-1">
            Six-member collaborative engineering group supporting Sri Lankan student wellbeing.
          </p>
        </div>

        <Link
          to={homePath}
          className="self-start inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-surface-card border border-outline-variant hover:border-soft-teal text-xs font-bold text-on-surface transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{isLoggedIn ? 'Back to dashboard' : 'Back to sign in'}</span>
        </Link>
      </div>

      <div className="rounded-lg bg-teal-tint/60 border border-soft-teal/40 p-4 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-teal-deep shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm text-[#00201C] leading-relaxed">
          SoulConnect is an educational prototype designed with privacy-by-default principles
          (AES-256 encryption, role-based access, consent withdrawal, and human crisis escalation).
          It supports and signposts—it never diagnoses medical conditions.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {TEAM_MEMBERS.map((member) => {
          const initials = member.name
            .split(' ')
            .map((p) => p[0])
            .join('')
            .slice(0, 2)
            .toUpperCase();

          return (
            <Card key={member.regNo} className="flex flex-col justify-between gap-4">
              <div className="flex flex-col gap-3">
                <div className="flex items-start gap-3">
                  <div
                    className={`w-11 h-11 rounded-full font-bold text-sm flex items-center justify-center shrink-0 ${member.badgeClass}`}
                  >
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-bold text-base text-on-surface">{member.name}</h2>
                    <p className="font-mono text-xs text-teal-deep font-bold mt-0.5 break-all">
                      {member.regNo}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-bold text-on-surface">{member.role}</p>
                  <p className="text-xs text-on-surface-muted mt-1 leading-relaxed">
                    {member.modules}
                  </p>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export default function TeamPage() {
  const { user, consent } = useAuth();
  const homePath = user ? getHomePathForRole(user.role, consent) : '/';

  if (user) {
    return (
      <AppLayout>
        <TeamContent homePath={homePath} isLoggedIn />
      </AppLayout>
    );
  }

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col justify-between">
      <header className="w-full max-w-6xl mx-auto px-6 py-5 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-soft-teal text-[#00201C] flex items-center justify-center shadow-sm">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <span className="font-display font-bold text-lg text-on-surface block leading-none">
              SoulConnect
            </span>
            <span className="text-xs text-on-surface-muted">Sri Lanka University Wellbeing</span>
          </div>
        </Link>

        <CrisisButton label="Crisis Help" />
      </header>

      <main className="flex-1 w-full px-6 py-6">
        <TeamContent homePath={homePath} isLoggedIn={false} />
      </main>

      <footer className="w-full max-w-6xl mx-auto px-6 py-4 text-center text-xs text-on-surface-muted">
        SoulConnect supports student wellbeing and never diagnoses medical conditions.
      </footer>
    </div>
  );
}
