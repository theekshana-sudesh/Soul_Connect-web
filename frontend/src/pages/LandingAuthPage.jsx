// Screen 1: Landing + Login / Student Register (aligned with UI design prototype).
// Automatically redirects already-authenticated users to their role-specific home route.

import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Lock,
  Smile,
  MessageCircle,
  BookOpen,
  Mail,
  Leaf,
} from 'lucide-react';
import { useAuth, getHomePathForRole } from '../context/AuthContext';
import CrisisButton from '../components/crisis/CrisisButton';

export default function LandingAuthPage() {
  const { user, consent, loading, login, register } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [acceptedDisclaimer, setAcceptedDisclaimer] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!loading && user) {
    return <Navigate to={getHomePathForRole(user.role, consent)} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      let data;
      if (tab === 'register') {
        data = await register({ name, email, password, acceptedDisclaimer });
      } else {
        data = await login(email, password);
      }
      navigate(getHomePathForRole(data.user.role, data.consent), { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col justify-between relative overflow-hidden">
      {/* Subtle decorative calm shapes */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -left-28 w-80 h-80 rounded-full bg-teal-tint/80 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -right-28 w-80 h-80 rounded-full bg-lavender-tint/80 blur-2xl"
      />

      {/* Top Header */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-6 py-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-soft-teal text-[#00201C] flex items-center justify-center shadow-sm">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <span className="font-display font-bold text-lg text-on-surface block leading-none">
              SoulConnect
            </span>
            <span className="text-xs text-on-surface-muted">Sri Lanka University Wellbeing</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-teal-tint text-[#00201C] font-bold text-xs">
            <Lock className="w-3.5 h-3.5" />
            Confidential &amp; stigma-free
          </span>
          <CrisisButton label="Crisis Help" />
        </div>
      </header>

      {/* Main Split Content */}
      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        {/* Left: Calm Hero */}
        <section className="lg:col-span-6 flex flex-col gap-6">
          <div className="inline-flex items-center gap-2 self-start px-3.5 py-1.5 rounded-full bg-lavender-tint text-[#130D58] text-xs font-bold">
            <Leaf className="w-3.5 h-3.5" />
            <span>Supporting student wellbeing, one connection at a time.</span>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl lg:text-[40px] lg:leading-[48px] font-bold text-on-surface">
            You don&apos;t have to carry it alone
          </h1>

          <p className="text-base sm:text-lg text-on-surface-muted max-w-prose leading-relaxed">
            A private, judgement-free first point of contact for university students across Sri
            Lanka—whether you&apos;re navigating exam pressure, feeling overwhelmed, or just need
            someone to talk to.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div className="bg-surface-card rounded-lg border border-outline-variant p-4 shadow-soft flex flex-col gap-2">
              <span className="w-9 h-9 rounded-full bg-teal-tint text-teal-deep inline-flex items-center justify-center">
                <Smile className="w-5 h-5" />
              </span>
              <h2 className="font-bold text-base text-on-surface">Check in</h2>
              <p className="text-xs text-on-surface-muted leading-relaxed">
                Track your mood and gentle stress indicators privately.
              </p>
            </div>

            <div className="bg-surface-card rounded-lg border border-outline-variant p-4 shadow-soft flex flex-col gap-2">
              <span className="w-9 h-9 rounded-full bg-lavender-tint text-lavender-deep inline-flex items-center justify-center">
                <MessageCircle className="w-5 h-5" />
              </span>
              <h2 className="font-bold text-base text-on-surface">Talk to someone</h2>
              <p className="text-xs text-on-surface-muted leading-relaxed">
                Book campus counsellors or share anonymously with peers.
              </p>
            </div>

            <div className="bg-surface-card rounded-lg border border-outline-variant p-4 shadow-soft flex flex-col gap-2">
              <span className="w-9 h-9 rounded-full bg-alert-amber-tint text-[#291800] inline-flex items-center justify-center">
                <BookOpen className="w-5 h-5" />
              </span>
              <h2 className="font-bold text-base text-on-surface">Find help</h2>
              <p className="text-xs text-on-surface-muted leading-relaxed">
                Explore breathing guides, sleep tips, and Sri Lankan helplines.
              </p>
            </div>
          </div>
        </section>

        {/* Right: Login / Register Card */}
        <section className="lg:col-span-6 w-full max-w-md mx-auto lg:ml-auto">
          <div className="bg-surface-card rounded-xl border border-outline-variant p-6 sm:p-8 shadow-soft flex flex-col gap-5">
            {/* Tabs */}
            <div role="tablist" aria-label="Account access" className="grid grid-cols-2 p-1.5 rounded-lg bg-surface-subtle gap-1">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'login'}
                onClick={() => {
                  setTab('login');
                  setError('');
                }}
                className={`py-2.5 px-4 rounded-md font-bold text-sm transition-colors ${
                  tab === 'login'
                    ? 'bg-surface-card text-on-surface shadow-sm'
                    : 'text-on-surface-muted hover:text-on-surface'
                }`}
              >
                Login
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'register'}
                onClick={() => {
                  setTab('register');
                  setError('');
                }}
                className={`py-2.5 px-4 rounded-md font-bold text-sm transition-colors ${
                  tab === 'register'
                    ? 'bg-surface-card text-on-surface shadow-sm'
                    : 'text-on-surface-muted hover:text-on-surface'
                }`}
              >
                Student Register
              </button>
            </div>

            {error && (
              <div className="rounded-lg bg-alert-amber-tint border border-alert-amber px-4 py-3 text-sm text-[#291800]">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {tab === 'register' && (
                <label className="flex flex-col gap-1.5">
                  <span className="font-bold text-xs text-on-surface">Full name</span>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Kavindi Jayasinghe"
                    className="w-full px-4 py-2.5 rounded-lg bg-surface text-on-surface border border-outline-variant focus:border-teal-deep focus:ring-2 focus:ring-soft-teal/40 focus:outline-none text-sm"
                  />
                </label>
              )}

              <label className="flex flex-col gap-1.5">
                <span className="font-bold text-xs text-on-surface">University email</span>
                <div className="relative flex items-center">
                  <Mail className="w-4 h-4 text-on-surface-muted absolute left-3.5 pointer-events-none" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="kavindi.j@stu.cmb.ac.lk"
                    className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-surface text-on-surface border border-outline-variant focus:border-teal-deep focus:ring-2 focus:ring-soft-teal/40 focus:outline-none text-sm"
                  />
                </div>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-bold text-xs text-on-surface">Password</span>
                <div className="relative flex items-center">
                  <Lock className="w-4 h-4 text-on-surface-muted absolute left-3.5 pointer-events-none" />
                  <input
                    type="password"
                    required
                    minLength={tab === 'register' ? 8 : 1}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={tab === 'register' ? 'At least 8 characters' : 'Enter your password'}
                    className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-surface text-on-surface border border-outline-variant focus:border-teal-deep focus:ring-2 focus:ring-soft-teal/40 focus:outline-none text-sm"
                  />
                </div>
              </label>

              {tab === 'register' && (
                <label className="flex items-start gap-2.5 pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptedDisclaimer}
                    onChange={(e) => setAcceptedDisclaimer(e.target.checked)}
                    className="mt-0.5 rounded-sm border-outline-variant text-teal-deep focus:ring-soft-teal"
                  />
                  <span className="text-xs text-on-surface-muted leading-relaxed">
                    I understand SoulConnect supports wellbeing and{' '}
                    <strong>never diagnoses or replaces professional care</strong>.
                  </span>
                </label>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full mt-1 py-3 px-6 rounded-lg bg-soft-teal text-[#00201C] hover:bg-teal-deep hover:text-white font-bold text-sm shadow-sm transition-colors disabled:opacity-60 cursor-pointer"
              >
                {submitting
                  ? 'Please wait...'
                  : tab === 'register'
                    ? 'Create private student account'
                    : 'Sign in to SoulConnect'}
              </button>
            </form>

            {tab === 'register' && (
              <p className="text-[11px] text-on-surface-muted text-center">
                Counsellor, Moderator, and Admin accounts are provisioned by university administrators.
              </p>
            )}
          </div>
        </section>
      </main>

      <footer className="relative z-10 w-full max-w-6xl mx-auto px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-on-surface-muted">
        <span>SoulConnect supports student wellbeing and never diagnoses medical conditions.</span>
        <Link to="/team" className="font-bold text-teal-deep hover:underline">
          Project Team (SE2204)
        </Link>
      </footer>
    </div>
  );
}
