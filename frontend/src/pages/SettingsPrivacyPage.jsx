// Privacy & Consent Settings page.
// Lets users view their account/alias details, adjust counsellor sharing, or withdraw consent anytime.

import { useState } from 'react';
import { Lock, ShieldCheck, ShieldOff, CheckCircle2 } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import Card from '../components/ui/Card';
import { useAuth } from '../context/AuthContext';

export default function SettingsPrivacyPage() {
  const { user, consent, hasActiveConsent, acceptConsent, withdrawConsent } = useAuth();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleToggleSharing = async () => {
    setMessage('');
    setError('');
    setBusy(true);
    try {
      const nextShare = !consent?.shareAssessmentsWithCounsellor;
      await acceptConsent(nextShare);
      setMessage(
        nextShare
          ? 'Counsellor triage sharing is now ON.'
          : 'Counsellor triage sharing is now OFF.'
      );
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update preference.');
    } finally {
      setBusy(false);
    }
  };

  const handleWithdraw = async () => {
    setMessage('');
    setError('');
    setBusy(true);
    try {
      const res = await withdrawConsent();
      setMessage(res.message);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not withdraw consent.');
    } finally {
      setBusy(false);
    }
  };

  const handleReAccept = async () => {
    setMessage('');
    setError('');
    setBusy(true);
    try {
      await acceptConsent(false);
      setMessage('Consent re-enabled (counsellor sharing starts off by default).');
    } catch (err) {
      setError(err.response?.data?.error || 'Could not save consent.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto flex flex-col gap-6">
        <div>
          <h1 className="text-2xl font-bold text-on-surface">Privacy &amp; Consent Settings</h1>
          <p className="text-sm text-on-surface-muted mt-1">
            Control what information you share and review your account privacy protections.
          </p>
        </div>

        {message && (
          <div className="rounded-lg bg-teal-tint border border-soft-teal px-4 py-3 text-sm text-teal-deep flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{message}</span>
          </div>
        )}

        {error && (
          <div className="rounded-lg bg-alert-amber-tint border border-alert-amber px-4 py-3 text-sm text-[#291800]">
            {error}
          </div>
        )}

        <Card className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-teal-tint text-teal-deep inline-flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-bold text-base text-on-surface">Your Account Summary</h2>
              <p className="text-xs text-on-surface-muted">
                Signed in as <strong>{user?.name}</strong> ({user?.email})
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div className="rounded-lg bg-surface p-3.5 border border-outline-variant">
              <p className="text-xs text-on-surface-muted">Role</p>
              <p className="font-bold text-sm text-on-surface capitalize mt-0.5">{user?.role}</p>
            </div>
            <div className="rounded-lg bg-surface p-3.5 border border-outline-variant">
              <p className="text-xs text-on-surface-muted">Anonymous Community Alias</p>
              <p className="font-bold text-sm text-on-surface mt-0.5">
                {user?.anonymousAlias || 'Not assigned'}
              </p>
            </div>
          </div>
        </Card>

        {user?.role === 'student' && (
          <Card className="flex flex-col gap-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <span
                  className={`w-10 h-10 rounded-full inline-flex items-center justify-center shrink-0 ${
                    hasActiveConsent
                      ? 'bg-teal-tint text-teal-deep'
                      : 'bg-alert-amber-tint text-[#291800]'
                  }`}
                >
                  {hasActiveConsent ? (
                    <ShieldCheck className="w-5 h-5" />
                  ) : (
                    <ShieldOff className="w-5 h-5" />
                  )}
                </span>
                <div>
                  <h2 className="font-bold text-base text-on-surface">
                    Consent Status:{' '}
                    <span className={hasActiveConsent ? 'text-teal-deep' : 'text-crisis-deep'}>
                      {hasActiveConsent ? 'Active' : 'Withdrawn / Not Accepted'}
                    </span>
                  </h2>
                  <p className="text-xs text-on-surface-muted mt-1 leading-relaxed">
                    {hasActiveConsent
                      ? `Accepted on ${new Date(consent.acceptedTermsAt).toLocaleString()}.`
                      : 'Self-assessments are paused until you accept privacy consent again.'}
                  </p>
                </div>
              </div>
            </div>

            {hasActiveConsent ? (
              <>
                <div className="rounded-lg bg-surface-subtle p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-bold text-sm text-on-surface">
                      Share assessment summaries with campus counsellors
                    </p>
                    <p className="text-xs text-on-surface-muted">
                      Currently{' '}
                      <strong>
                        {consent.shareAssessmentsWithCounsellor ? 'Enabled' : 'Disabled'}
                      </strong>
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleToggleSharing}
                    className="px-4 py-2 rounded-lg bg-lavender-tint text-[#130D58] border border-warm-lavender hover:bg-warm-lavender/30 font-bold text-xs transition-colors cursor-pointer"
                  >
                    {consent.shareAssessmentsWithCounsellor ? 'Turn Off' : 'Turn On'}
                  </button>
                </div>

                <div className="pt-2 border-t border-outline-variant flex items-center justify-between gap-4">
                  <p className="text-xs text-on-surface-muted">
                    Withdrawing consent immediately stops counsellor access to your assessment
                    summaries.
                  </p>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleWithdraw}
                    className="px-4 py-2 rounded-lg bg-alert-amber-tint text-[#291800] border border-alert-amber hover:bg-alert-amber font-bold text-xs shrink-0 transition-colors cursor-pointer"
                  >
                    Withdraw Consent
                  </button>
                </div>
              </>
            ) : (
              <div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleReAccept}
                  className="px-5 py-2.5 rounded-lg bg-soft-teal text-[#00201C] hover:bg-teal-deep hover:text-white font-bold text-sm transition-colors cursor-pointer"
                >
                  Accept Privacy Consent Again
                </button>
              </div>
            )}
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
