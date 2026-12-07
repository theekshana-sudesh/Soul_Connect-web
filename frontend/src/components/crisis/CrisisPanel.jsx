// Slide-over Crisis Support Panel (Screen 11 in UI design prototypes).
// Provides Sri Lankan helplines, a grounding breathing tip, counsellor link, and "Alert campus support".

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Wind, Phone, MessageCircle, AlertTriangle, CheckCircle2, LifeBuoy } from 'lucide-react';
import { useCrisis } from '../../context/CrisisContext';
import { useAuth } from '../../context/AuthContext';
import apiClient from '../../api/client';

const HELPLINES = [
  {
    name: 'Sri Lanka Sumithrayo',
    description: 'Confidential emotional support (placeholder demo info)',
    number: '011 269 2909',
  },
  {
    name: 'CCCline Helpline',
    description: 'Toll-free, Sinhala / Tamil / English',
    number: '1333',
  },
  {
    name: 'National Mental Health Helpline',
    description: 'NIMH 24-hour support',
    number: '1926',
  },
];

export default function CrisisPanel() {
  const { isCrisisOpen, closeCrisis } = useCrisis();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [alertSending, setAlertSending] = useState(false);
  const [alertResult, setAlertResult] = useState('');
  const [alertError, setAlertError] = useState('');

  if (!isCrisisOpen) return null;

  const handleMessageCounsellor = () => {
    closeCrisis();
    if (user?.role === 'student') {
      navigate('/appointments');
    } else {
      navigate('/');
    }
  };

  const handleAlertCampus = async () => {
    setAlertError('');
    setAlertResult('');

    if (!user) {
      setAlertError('Please sign in as a student to send a campus alert, or call a helpline above right away.');
      return;
    }

    if (user.role !== 'student') {
      setAlertError('Campus support alerts are intended for student accounts. Use the helplines above for immediate help.');
      return;
    }

    setAlertSending(true);
    try {
      const res = await apiClient.post('/crisis/alert', {});
      setAlertResult(res.data.message);
    } catch (err) {
      setAlertError(err.response?.data?.error || 'Unable to send alert. Please call a helpline above directly.');
    } finally {
      setAlertSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-on-surface/40 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="crisis-panel-title"
    >
      <div className="bg-surface-card w-full max-w-md h-full p-6 sm:p-8 shadow-xl border-l border-outline-variant flex flex-col justify-between gap-6 overflow-y-auto">
        <div className="flex flex-col gap-5">
          {/* Header */}
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-crisis-tint text-crisis-deep font-bold text-xs">
              <LifeBuoy className="w-4 h-4" />
              Immediate Support
            </span>
            <button
              type="button"
              onClick={closeCrisis}
              aria-label="Close crisis support panel"
              className="w-9 h-9 rounded-full bg-surface-subtle text-on-surface hover:bg-outline-variant flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Calm Headline */}
          <div>
            <h2 id="crisis-panel-title" className="text-xl font-bold text-on-surface">
              You are not alone. Help is available right now.
            </h2>
            <p className="text-sm text-on-surface-muted mt-1.5 leading-relaxed">
              Take one slow breath. Reach out to someone who can listen—confidentially and without judgement.
            </p>
          </div>

          {/* Grounding Breathing Tip */}
          <div className="rounded-lg bg-teal-tint/70 border border-soft-teal/40 p-4 flex items-start gap-3">
            <span className="w-10 h-10 rounded-full bg-soft-teal text-white inline-flex items-center justify-center shrink-0">
              <Wind className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-bold text-sm text-on-surface">Grounding tip</h3>
              <p className="text-sm text-on-surface-muted mt-0.5">
                Breathe in for <strong>4 seconds</strong>, hold for <strong>4 seconds</strong>, and breathe out slowly for <strong>6 seconds</strong>.
              </p>
            </div>
          </div>

          {/* Helplines */}
          <div className="flex flex-col gap-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wide text-on-surface-muted">
              24/7 Confidential Helplines
            </h3>
            {HELPLINES.map((line) => (
              <div
                key={line.name}
                className="p-3.5 rounded-lg bg-surface border border-outline-variant flex items-center justify-between gap-3"
              >
                <div>
                  <p className="font-bold text-sm text-on-surface">{line.name}</p>
                  <p className="text-xs text-on-surface-muted">{line.description}</p>
                </div>
                <span className="inline-flex items-center gap-1 font-mono text-sm font-bold text-teal-deep shrink-0">
                  <Phone className="w-3.5 h-3.5" />
                  {line.number}
                </span>
              </div>
            ))}
          </div>

          {alertResult && (
            <div className="rounded-lg bg-teal-tint border border-soft-teal p-3.5 text-sm text-teal-deep flex items-start gap-2">
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{alertResult}</span>
            </div>
          )}

          {alertError && (
            <div className="rounded-lg bg-alert-amber-tint border border-alert-amber p-3.5 text-sm text-on-surface">
              {alertError}
            </div>
          )}
        </div>

        {/* Crisis Actions */}
        <div className="flex flex-col gap-3 pt-4 border-t border-outline-variant">
          <button
            type="button"
            onClick={handleMessageCounsellor}
            className="w-full py-3 px-5 rounded-lg bg-crisis-coral text-[#410007] hover:bg-crisis-deep hover:text-white font-bold text-sm shadow-sm transition-colors flex items-center justify-center gap-2"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Message a counsellor now</span>
          </button>
          <button
            type="button"
            onClick={handleAlertCampus}
            disabled={alertSending}
            className="w-full py-3 px-5 rounded-lg bg-crisis-tint text-crisis-deep border border-crisis-coral hover:bg-crisis-coral hover:text-[#410007] font-bold text-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <AlertTriangle className="w-4 h-4" />
            <span>{alertSending ? 'Sending alert...' : 'Alert campus support'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
