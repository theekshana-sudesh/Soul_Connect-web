// Screen 2: Plain-language Privacy & Consent screen (aligned with UI design prototype).
// Stored in the `consents` table and can be withdrawn anytime in Settings.

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Lock,
  ClipboardCheck,
  EyeOff,
  Trash2,
  ShieldAlert,
  Share2,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function ConsentPage() {
  const { acceptConsent } = useAuth();
  const navigate = useNavigate();

  const [shareWithCounsellor, setShareWithCounsellor] = useState(false);
  const [showMoreInfo, setShowMoreInfo] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleContinue = async () => {
    setError('');
    setSubmitting(true);
    try {
      await acceptConsent(shareWithCounsellor);
      navigate('/student', { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || 'Could not save your consent preference.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col justify-between px-6 py-8">
      {/* Minimal Onboarding Header */}
      <header className="w-full max-w-3xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-soft-teal text-[#00201C] flex items-center justify-center">
            <Sparkles className="w-5 h-5" />
          </div>
          <span className="font-display font-bold text-lg text-on-surface">SoulConnect</span>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-tint text-[#00201C] font-bold text-xs">
          <Lock className="w-3.5 h-3.5" />
          Your check-ins are private.
        </span>
      </header>

      {/* Main Consent Card */}
      <main className="w-full max-w-3xl mx-auto my-8">
        <div className="bg-surface-card rounded-xl border border-outline-variant p-6 sm:p-10 shadow-soft flex flex-col gap-7">
          <div className="flex flex-col gap-2 text-center max-w-xl mx-auto">
            <span className="inline-flex items-center self-center px-3 py-1 rounded-full bg-lavender-tint text-[#130D58] font-bold text-xs">
              Step 1 of 1 &bull; Privacy &amp; Consent
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-on-surface">
              Before we begin
            </h1>
            <p className="text-base text-on-surface-muted">
              Your privacy comes first. Here is a clear summary of how your information is handled
              on SoulConnect.
            </p>
          </div>

          {/* Four Icon Sections */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-lg bg-surface p-5 border border-outline-variant flex items-start gap-3.5">
              <span className="w-10 h-10 rounded-full bg-teal-tint text-teal-deep shrink-0 inline-flex items-center justify-center">
                <ClipboardCheck className="w-5 h-5" />
              </span>
              <div>
                <h2 className="font-bold text-sm text-on-surface">What data we collect</h2>
                <p className="text-xs text-on-surface-muted mt-1 leading-relaxed">
                  Your daily mood check-ins, self-assessment reflections, and appointment bookings.
                  Sensitive free-text notes are encrypted with AES-256.
                </p>
              </div>
            </div>

            <div className="rounded-lg bg-surface p-5 border border-outline-variant flex items-start gap-3.5">
              <span className="w-10 h-10 rounded-full bg-lavender-tint text-lavender-deep shrink-0 inline-flex items-center justify-center">
                <EyeOff className="w-5 h-5" />
              </span>
              <div>
                <h2 className="font-bold text-sm text-on-surface">Who can see it</h2>
                <p className="text-xs text-on-surface-muted mt-1 leading-relaxed">
                  Only you, unless you turn on counsellor sharing below. Administrators only ever
                  see anonymised campus totals.
                </p>
              </div>
            </div>

            <div className="rounded-lg bg-surface p-5 border border-outline-variant flex items-start gap-3.5">
              <span className="w-10 h-10 rounded-full bg-teal-tint text-teal-deep shrink-0 inline-flex items-center justify-center">
                <Trash2 className="w-5 h-5" />
              </span>
              <div>
                <h2 className="font-bold text-sm text-on-surface">Withdraw anytime</h2>
                <p className="text-xs text-on-surface-muted mt-1 leading-relaxed">
                  You can withdraw your consent at any moment in Privacy &amp; Settings, stopping
                  counsellor sharing immediately.
                </p>
              </div>
            </div>

            <div className="rounded-lg bg-alert-amber-tint/70 p-5 border border-alert-amber flex items-start gap-3.5">
              <span className="w-10 h-10 rounded-full bg-alert-amber text-[#291800] shrink-0 inline-flex items-center justify-center">
                <ShieldAlert className="w-5 h-5" />
              </span>
              <div>
                <h2 className="font-bold text-sm text-on-surface">Emergency safety note</h2>
                <p className="text-xs text-on-surface mt-1 leading-relaxed">
                  If you indicate immediate risk of self-harm, a human campus counsellor will be
                  alerted and crisis helplines will appear right away.
                </p>
              </div>
            </div>
          </div>

          {/* Sharing Toggle (Off by default) */}
          <div className="rounded-lg bg-surface-subtle p-5 flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Share2 className="w-5 h-5 text-lavender-deep shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-sm text-on-surface">
                  Share my assessment summaries with my campus counsellor
                </p>
                <p className="text-xs text-on-surface-muted mt-0.5">
                  Off by default. Helps counsellors see your consented triage summary if you need
                  support.
                </p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={shareWithCounsellor}
                onChange={(e) => setShareWithCounsellor(e.target.checked)}
                aria-label="Share my assessment summaries with my campus counsellor"
                className="sr-only peer"
              />
              <div className="w-12 h-7 bg-outline-variant rounded-full peer peer-checked:bg-soft-teal after:content-[''] after:absolute after:top-1 after:left-1 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-transform peer-checked:after:translate-x-5" />
            </label>
          </div>

          {showMoreInfo && (
            <div className="rounded-lg bg-lavender-tint/60 border border-warm-lavender p-4 text-xs text-on-surface leading-relaxed">
              <strong>How your data is protected:</strong> Passwords are hashed with bcrypt, API
              access uses role-scoped JWT tokens, sensitive mood and appointment notes are encrypted
              using AES-256-GCM on the server, and peer-support posts can use a random calm alias so
              other students never see your real name.
            </div>
          )}

          {error && (
            <div className="rounded-lg bg-alert-amber-tint border border-alert-amber px-4 py-3 text-sm text-[#291800]">
              {error}
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-1">
            <button
              type="button"
              onClick={() => setShowMoreInfo((prev) => !prev)}
              className="w-full sm:w-auto px-6 py-3 rounded-lg bg-lavender-tint text-[#130D58] border border-warm-lavender hover:bg-warm-lavender/30 font-bold text-sm transition-colors cursor-pointer"
            >
              {showMoreInfo ? 'Hide details' : 'Learn more'}
            </button>

            <button
              type="button"
              onClick={handleContinue}
              disabled={submitting}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3 rounded-lg bg-soft-teal text-[#00201C] hover:bg-teal-deep hover:text-white font-bold text-sm shadow-sm transition-colors disabled:opacity-60 cursor-pointer"
            >
              <span>{submitting ? 'Saving...' : 'I agree and continue'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </main>

      <footer className="w-full max-w-3xl mx-auto text-center text-xs text-on-surface-muted">
        SoulConnect supports student wellbeing and never diagnoses medical conditions.
      </footer>
    </div>
  );
}
