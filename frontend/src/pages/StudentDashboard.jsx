// Student Dashboard (Phase 1 shell — full mood check-in, charts, and recommendations arrive in Phase 2).

import { Link } from 'react-router-dom';
import { ClipboardCheck, Calendar, Users, BookOpen, ShieldCheck } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import Card from '../components/ui/Card';
import { useAuth } from '../context/AuthContext';

export default function StudentDashboard() {
  const { user, consent, hasActiveConsent } = useAuth();

  return (
    <AppLayout>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-on-surface">
              Welcome back, {user?.name}. How are you feeling today?
            </h1>
            <p className="text-sm text-on-surface-muted mt-1">
              SoulConnect supports your wellbeing and never replaces professional medical care.
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 self-start px-3 py-1.5 rounded-full text-xs font-bold ${
              hasActiveConsent
                ? 'bg-teal-tint text-teal-deep'
                : 'bg-alert-amber-tint text-[#291800]'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            {hasActiveConsent
              ? consent?.shareAssessmentsWithCounsellor
                ? 'Consent active (Counsellor sharing ON)'
                : 'Consent active (Private only)'
              : 'Consent withdrawn'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Card className="flex flex-col justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-full bg-teal-tint text-teal-deep flex items-center justify-center shrink-0">
                <ClipboardCheck className="w-5 h-5" />
              </span>
              <div>
                <h2 className="font-bold text-base text-on-surface">
                  Mood Check-in &amp; Self-Assessment
                </h2>
                <p className="text-sm text-on-surface-muted mt-1">
                  Track daily mood and gentle PHQ-9 / GAD-7 reflections privately. (Built in Phase 2)
                </p>
              </div>
            </div>
            <Link
              to="/assessment"
              className="self-start px-4 py-2 rounded-lg bg-soft-teal text-[#00201C] hover:bg-teal-deep hover:text-white font-bold text-xs transition-colors"
            >
              Open Self Check-in
            </Link>
          </Card>

          <Card className="flex flex-col justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-full bg-lavender-tint text-lavender-deep flex items-center justify-center shrink-0">
                <Calendar className="w-5 h-5" />
              </span>
              <div>
                <h2 className="font-bold text-base text-on-surface">Book a Campus Counsellor</h2>
                <p className="text-sm text-on-surface-muted mt-1">
                  Browse available slots and share an encrypted note before your session. (Built in Phase 3)
                </p>
              </div>
            </div>
            <Link
              to="/appointments"
              className="self-start px-4 py-2 rounded-lg bg-lavender-tint text-[#130D58] border border-warm-lavender hover:bg-warm-lavender/30 font-bold text-xs transition-colors"
            >
              Browse Counsellors
            </Link>
          </Card>

          <Card className="flex flex-col justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-full bg-teal-tint text-teal-deep flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </span>
              <div>
                <h2 className="font-bold text-base text-on-surface">Moderated Peer Support</h2>
                <p className="text-sm text-on-surface-muted mt-1">
                  Share anonymously as <strong>{user?.anonymousAlias}</strong> in a safe, moderated feed. (Built in Phase 4)
                </p>
              </div>
            </div>
            <Link
              to="/community"
              className="self-start px-4 py-2 rounded-lg bg-surface-subtle hover:bg-outline-variant text-on-surface font-bold text-xs transition-colors"
            >
              Visit Community
            </Link>
          </Card>

          <Card className="flex flex-col justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-full bg-alert-amber-tint text-[#291800] flex items-center justify-center shrink-0">
                <BookOpen className="w-5 h-5" />
              </span>
              <div>
                <h2 className="font-bold text-base text-on-surface">Self-Help Resource Library</h2>
                <p className="text-sm text-on-surface-muted mt-1">
                  Grounding exercises, exam stress articles, and Sri Lankan helplines. (Built in Phase 5)
                </p>
              </div>
            </div>
            <Link
              to="/resources"
              className="self-start px-4 py-2 rounded-lg bg-surface-subtle hover:bg-outline-variant text-on-surface font-bold text-xs transition-colors"
            >
              Explore Resources
            </Link>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
