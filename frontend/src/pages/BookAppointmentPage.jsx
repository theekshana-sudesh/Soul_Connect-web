// Screen 6: Confidential Counsellor Appointment Booking & "My Appointments" tab.
// Supports counsellor selection, free slot chips, encrypted booking note, cancel, and reschedule.

import { useEffect, useState } from 'react';
import { Calendar, Clock, Lock, CheckCircle2, RefreshCw, XCircle } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import Card from '../components/ui/Card';
import apiClient from '../api/client';

function formatSlotTime(iso) {
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function statusBadgeClass(status) {
  switch (status) {
    case 'CONFIRMED':
      return 'bg-teal-tint text-teal-deep';
    case 'REQUESTED':
      return 'bg-alert-amber-tint text-[#291800]';
    case 'COMPLETED':
      return 'bg-lavender-tint text-[#130D58]';
    default:
      return 'bg-surface-subtle text-on-surface-muted';
  }
}

export default function BookAppointmentPage() {
  const [tab, setTab] = useState('book'); // 'book' | 'mine'
  const [counsellors, setCounsellors] = useState([]);
  const [selectedCounsellorId, setSelectedCounsellorId] = useState(null);
  const [selectedSlotId, setSelectedSlotId] = useState(null);
  const [reason, setReason] = useState('');
  const [appointments, setAppointments] = useState([]);
  const [rescheduleTargetId, setRescheduleTargetId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [cRes, aRes] = await Promise.all([
        apiClient.get('/counsellors'),
        apiClient.get('/appointments/me'),
      ]);
      setCounsellors(cRes.data.counsellors);
      setAppointments(aRes.data.appointments);
      if (cRes.data.counsellors.length > 0 && !selectedCounsellorId) {
        setSelectedCounsellorId(cRes.data.counsellors[0].id);
      }
    } catch (err) {
      setError('Could not load counsellor availability.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const activeCounsellor =
    counsellors.find((c) => c.id === selectedCounsellorId) || counsellors[0] || null;

  const handleBook = async (e) => {
    e.preventDefault();
    if (!selectedSlotId) {
      setError('Please pick a free time slot first.');
      return;
    }

    setSubmitting(true);
    setError('');
    setMessage('');
    try {
      await apiClient.post('/appointments', {
        slotId: selectedSlotId,
        reason: reason.trim() || null,
      });
      setReason('');
      setSelectedSlotId(null);
      setMessage('Your appointment request has been booked privately.');
      await loadData();
      setTab('mine');
    } catch (err) {
      setError(err.response?.data?.error || 'Could not complete booking.');
      await loadData();
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (appointmentId) => {
    setError('');
    setMessage('');
    try {
      await apiClient.patch(`/appointments/${appointmentId}/status`, { status: 'CANCELLED' });
      setMessage('Appointment cancelled and time slot released.');
      await loadData();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not cancel appointment.');
    }
  };

  const handleReschedule = async (appointmentId, newSlotId) => {
    setError('');
    setMessage('');
    try {
      await apiClient.patch(`/appointments/${appointmentId}/reschedule`, { newSlotId });
      setRescheduleTargetId(null);
      setMessage('Appointment rescheduled cleanly.');
      await loadData();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not reschedule appointment.');
    }
  };

  const allFreeSlots = counsellors.flatMap((c) =>
    (c.availabilitySlots || []).map((slot) => ({
      ...slot,
      counsellorName: c.name,
    }))
  );

  return (
    <AppLayout>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-on-surface">Confidential Counselling</h1>
            <p className="text-sm text-on-surface-muted mt-0.5">
              Free for enrolled university students. Pick a counsellor and free time slot.
            </p>
          </div>

          <div className="inline-flex p-1.5 rounded-lg bg-surface-subtle gap-1 self-start">
            <button
              type="button"
              onClick={() => setTab('book')}
              className={`px-4 py-2 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                tab === 'book'
                  ? 'bg-surface-card text-on-surface shadow-sm'
                  : 'text-on-surface-muted hover:text-on-surface'
              }`}
            >
              Book a session
            </button>
            <button
              type="button"
              onClick={() => setTab('mine')}
              className={`px-4 py-2 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                tab === 'mine'
                  ? 'bg-surface-card text-on-surface shadow-sm'
                  : 'text-on-surface-muted hover:text-on-surface'
              }`}
            >
              My appointments ({appointments.length})
            </button>
          </div>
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

        {loading ? (
          <Card>
            <p className="text-sm text-on-surface-muted">Loading counsellors and time slots...</p>
          </Card>
        ) : tab === 'book' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Counsellor Cards */}
            <div className="lg:col-span-5 flex flex-col gap-4">
              <h2 className="font-bold text-base text-on-surface">Choose a counsellor</h2>
              {counsellors.length === 0 ? (
                <Card>
                  <p className="text-sm text-on-surface-muted">
                    No counsellors available yet. Counsellors can add slots from their dashboard.
                  </p>
                </Card>
              ) : (
                counsellors.map((c) => {
                  const selected = activeCounsellor?.id === c.id;
                  const initials = c.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase();

                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setSelectedCounsellorId(c.id);
                        setSelectedSlotId(null);
                      }}
                      className={`text-left bg-surface-card rounded-lg p-5 shadow-soft transition-colors cursor-pointer flex flex-col gap-3 ${
                        selected
                          ? 'border-2 border-soft-teal'
                          : 'border border-outline-variant hover:border-soft-teal'
                      }`}
                    >
                      <div className="flex items-start gap-3.5">
                        <div className="w-12 h-12 rounded-full bg-lavender-tint text-lavender-deep font-bold text-base flex items-center justify-center shrink-0">
                          {initials}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="font-bold text-base text-on-surface">{c.name}</h3>
                            {selected && <CheckCircle2 className="w-4 h-4 text-teal-deep shrink-0" />}
                          </div>
                          <p className="text-xs text-on-surface-muted">
                            {c.counsellorProfile?.title || 'University Counsellor'} &bull;{' '}
                            {c.availabilitySlots?.length || 0} open slot(s)
                          </p>
                        </div>
                      </div>
                      {c.counsellorProfile?.bio && (
                        <p className="text-xs text-on-surface-muted leading-relaxed">
                          {c.counsellorProfile.bio}
                        </p>
                      )}
                      {c.counsellorProfile?.specialties?.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {c.counsellorProfile.specialties.map((spec) => (
                            <span
                              key={spec}
                              className="px-2.5 py-0.5 rounded-full bg-teal-tint text-[#00201C] text-[11px] font-bold"
                            >
                              {spec}
                            </span>
                          ))}
                        </div>
                      )}
                    </button>
                  );
                })
              )}
            </div>

            {/* Slot Chips + Encrypted Note Form */}
            <Card className="lg:col-span-7 flex flex-col gap-5">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-lg text-on-surface">Select an available time</h2>
                {activeCounsellor && (
                  <span className="text-xs font-bold text-teal-deep">{activeCounsellor.name}</span>
                )}
              </div>

              {!activeCounsellor?.availabilitySlots?.length ? (
                <div className="rounded-lg bg-surface p-5 border border-dashed border-outline-variant text-sm text-on-surface-muted">
                  No open slots listed for this counsellor right now. Try selecting another
                  counsellor or check back soon.
                </div>
              ) : (
                <form onSubmit={handleBook} className="flex flex-col gap-5">
                  <div className="flex flex-wrap gap-2.5">
                    {activeCounsellor.availabilitySlots.map((slot) => {
                      const picked = selectedSlotId === slot.id;
                      return (
                        <button
                          key={slot.id}
                          type="button"
                          onClick={() => setSelectedSlotId(slot.id)}
                          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                            picked
                              ? 'bg-soft-teal text-[#00201C] shadow-sm'
                              : 'bg-surface border border-outline-variant text-on-surface hover:border-soft-teal'
                          }`}
                        >
                          <Clock className="w-3.5 h-3.5" />
                          <span>{formatSlotTime(slot.startTime)}</span>
                        </button>
                      );
                    })}
                  </div>

                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-bold text-on-surface">
                      What would you like to talk about? (Optional)
                    </span>
                    <textarea
                      rows={3}
                      maxLength={500}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="e.g. Feeling overwhelmed ahead of semester exams and struggling to sleep..."
                      className="w-full px-4 py-3 rounded-lg bg-surface text-on-surface border border-outline-variant focus:border-teal-deep focus:ring-2 focus:ring-soft-teal/40 focus:outline-none text-sm"
                    />
                    <span className="inline-flex items-center gap-1.5 text-xs text-teal-deep">
                      <Lock className="w-3.5 h-3.5" />
                      AES-256 encrypted. Only you and your counsellor can read this.
                    </span>
                  </label>

                  <button
                    type="submit"
                    disabled={submitting || !selectedSlotId}
                    className="self-start px-6 py-3 rounded-lg bg-soft-teal text-[#00201C] hover:bg-teal-deep hover:text-white font-bold text-sm shadow-sm transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {submitting ? 'Confirming...' : 'Confirm appointment'}
                  </button>
                </form>
              )}
            </Card>
          </div>
        ) : (
          /* My Appointments Tab */
          <div className="flex flex-col gap-4">
            {appointments.length === 0 ? (
              <Card>
                <p className="text-sm text-on-surface-muted">
                  You don&apos;t have any appointments yet. Switch to &ldquo;Book a session&rdquo;
                  to schedule one confidentially.
                </p>
              </Card>
            ) : (
              appointments.map((appt) => {
                const canModify = ['REQUESTED', 'CONFIRMED'].includes(appt.status);
                return (
                  <Card key={appt.id} className="flex flex-col gap-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <span className="w-10 h-10 rounded-full bg-teal-tint text-teal-deep flex items-center justify-center shrink-0">
                          <Calendar className="w-5 h-5" />
                        </span>
                        <div>
                          <h3 className="font-bold text-base text-on-surface">
                            {appt.counsellor?.name}
                          </h3>
                          <p className="text-xs text-on-surface-muted font-mono mt-0.5">
                            {formatSlotTime(appt.slot.startTime)}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`self-start px-3 py-1 rounded-full text-xs font-bold ${statusBadgeClass(
                          appt.status
                        )}`}
                      >
                        {appt.status}
                      </span>
                    </div>

                    {appt.reason && (
                      <div className="rounded-lg bg-surface p-3 border border-outline-variant text-xs text-on-surface flex items-start gap-2">
                        <Lock className="w-3.5 h-3.5 text-teal-deep shrink-0 mt-0.5" />
                        <span>{appt.reason}</span>
                      </div>
                    )}

                    {canModify && (
                      <div className="flex flex-wrap gap-2 pt-2 border-t border-outline-variant">
                        <button
                          type="button"
                          onClick={() =>
                            setRescheduleTargetId(
                              rescheduleTargetId === appt.id ? null : appt.id
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-lavender-tint text-[#130D58] border border-warm-lavender text-xs font-bold cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>Reschedule</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCancel(appt.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-surface-subtle hover:bg-alert-amber-tint text-on-surface text-xs font-bold cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Cancel</span>
                        </button>
                      </div>
                    )}

                    {rescheduleTargetId === appt.id && (
                      <div className="rounded-lg bg-surface p-4 border border-outline-variant flex flex-col gap-2">
                        <p className="text-xs font-bold text-on-surface">
                          Pick a new free slot:
                        </p>
                        {allFreeSlots.length === 0 ? (
                          <p className="text-xs text-on-surface-muted">
                            No other free slots available right now.
                          </p>
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            {allFreeSlots.map((slot) => (
                              <button
                                key={slot.id}
                                type="button"
                                onClick={() => handleReschedule(appt.id, slot.id)}
                                className="px-3 py-1.5 rounded-full bg-teal-tint text-teal-deep hover:bg-soft-teal hover:text-white text-xs font-bold cursor-pointer"
                              >
                                {slot.counsellorName} &bull; {formatSlotTime(slot.startTime)}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </Card>
                );
              })
            )}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
