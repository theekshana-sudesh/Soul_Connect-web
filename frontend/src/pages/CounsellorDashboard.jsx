// Screen 9: Counsellor Dashboard.
// Displays appointment schedule (with decrypted booking notes), consented-only triage list,
// human escalations, and availability slot manager.

import { useEffect, useState } from 'react';
import {
  Calendar,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Plus,
  Trash2,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import Card from '../components/ui/Card';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function CounsellorDashboard() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [triage, setTriage] = useState({ escalations: [], consentedTriage: [] });
  const [slots, setSlots] = useState([]);
  const [selectedAppt, setSelectedAppt] = useState(null);

  // Add availability slot form
  const [dateInput, setDateInput] = useState('');
  const [timeInput, setTimeInput] = useState('10:00');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadWorkspace = async () => {
    setLoading(true);
    try {
      const [apptRes, triageRes, slotsRes] = await Promise.all([
        apiClient.get('/appointments/me'),
        apiClient.get('/counsellor/triage'),
        apiClient.get('/slots/me'),
      ]);
      setAppointments(apptRes.data.appointments);
      setTriage(triageRes.data);
      setSlots(slotsRes.data.slots);
      if (apptRes.data.appointments.length > 0 && !selectedAppt) {
        setSelectedAppt(apptRes.data.appointments[0]);
      }
    } catch (err) {
      setError('Could not load counsellor workspace.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkspace();
  }, []);

  const handleUpdateApptStatus = async (id, status) => {
    setError('');
    setMessage('');
    try {
      await apiClient.patch(`/appointments/${id}/status`, { status });
      setMessage(`Appointment marked as ${status}.`);
      await loadWorkspace();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update appointment.');
    }
  };

  const handleUpdateEscalation = async (id, status) => {
    setError('');
    setMessage('');
    try {
      await apiClient.patch(`/escalations/${id}`, { status });
      setMessage(`Escalation marked ${status}.`);
      await loadWorkspace();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update escalation.');
    }
  };

  const handleCreateSlot = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    if (!dateInput || !timeInput) {
      setError('Choose a future date and start time.');
      return;
    }

    const start = new Date(`${dateInput}T${timeInput}:00`);
    const end = new Date(start.getTime() + 45 * 60 * 1000);

    try {
      await apiClient.post('/slots', {
        startTime: start.toISOString(),
        endTime: end.toISOString(),
      });
      setMessage('45-minute availability slot added.');
      await loadWorkspace();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not add availability slot.');
    }
  };

  const handleDeleteSlot = async (slotId) => {
    setError('');
    setMessage('');
    try {
      await apiClient.delete(`/slots/${slotId}`);
      setMessage('Open slot removed.');
      await loadWorkspace();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not remove slot.');
    }
  };

  const pendingCount = appointments.filter((a) => a.status === 'REQUESTED').length;
  const activeCount = appointments.filter((a) => ['REQUESTED', 'CONFIRMED'].includes(a.status)).length;
  const urgentCount = triage.escalations.length;

  return (
    <AppLayout>
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-2xl font-bold text-on-surface">Counsellor Desk &mdash; {user?.name}</h1>
          <p className="text-sm text-on-surface-muted mt-1">
            Only consented student summaries, human escalations, and your assigned sessions appear
            here.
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

        {/* Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <Card className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-on-surface-muted">Active Sessions</p>
              <p className="text-2xl font-bold text-on-surface mt-1">{activeCount}</p>
            </div>
            <span className="w-10 h-10 rounded-full bg-teal-tint text-teal-deep flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </span>
          </Card>

          <Card className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-on-surface-muted">Pending Requests</p>
              <p className="text-2xl font-bold text-on-surface mt-1">{pendingCount}</p>
            </div>
            <span className="w-10 h-10 rounded-full bg-alert-amber-tint text-[#291800] flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </span>
          </Card>

          <Card className="flex items-center justify-between border-crisis-coral">
            <div>
              <p className="text-xs font-bold text-crisis-deep">Open Escalations</p>
              <p className="text-2xl font-bold text-crisis-deep mt-1">{urgentCount}</p>
            </div>
            <span className="w-10 h-10 rounded-full bg-crisis-tint text-crisis-deep flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </span>
          </Card>
        </div>

        {loading ? (
          <Card>
            <p className="text-sm text-on-surface-muted">Loading schedule and triage data...</p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 7 cols: Schedule + Consented Triage */}
            <div className="lg:col-span-7 flex flex-col gap-6">
              {/* Urgent Human Escalations */}
              <Card className="flex flex-col gap-3 border-crisis-coral/60">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-base text-on-surface flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-crisis-deep" />
                    <span>Active Escalations</span>
                  </h2>
                  <span className="text-xs text-on-surface-muted">Human follow-up queue</span>
                </div>

                {triage.escalations.length === 0 ? (
                  <p className="text-xs text-on-surface-muted">No open crisis escalations.</p>
                ) : (
                  <div className="flex flex-col gap-2.5">
                    {triage.escalations.map((esc) => (
                      <div
                        key={esc.id}
                        className="p-3.5 rounded-lg bg-crisis-tint/60 border border-crisis-coral/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <p className="font-bold text-sm text-on-surface">
                            {esc.student?.name}{' '}
                            <span className="text-xs font-normal text-on-surface-muted">
                              ({esc.sourceType})
                            </span>
                          </p>
                          <p className="text-xs text-[#410007] mt-0.5">{esc.reason}</p>
                        </div>
                        <div className="flex gap-2 shrink-0">
                          {esc.status === 'OPEN' && (
                            <button
                              type="button"
                              onClick={() => handleUpdateEscalation(esc.id, 'ACKNOWLEDGED')}
                              className="px-3 py-1.5 rounded-md bg-white border border-crisis-coral text-xs font-bold text-crisis-deep cursor-pointer"
                            >
                              Acknowledge
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleUpdateEscalation(esc.id, 'RESOLVED')}
                            className="px-3 py-1.5 rounded-md bg-soft-teal text-[#00201C] text-xs font-bold cursor-pointer"
                          >
                            Mark Resolved
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              {/* Counsellor Appointment Schedule */}
              <Card className="flex flex-col gap-4">
                <h2 className="font-bold text-base text-on-surface">Your Appointment Schedule</h2>
                {appointments.length === 0 ? (
                  <p className="text-xs text-on-surface-muted">No appointments booked yet.</p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {appointments.map((appt) => (
                      <div
                        key={appt.id}
                        onClick={() => setSelectedAppt(appt)}
                        className={`p-4 rounded-lg border transition-colors cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          selectedAppt?.id === appt.id
                            ? 'border-2 border-soft-teal bg-teal-tint/25'
                            : 'border-outline-variant bg-surface hover:border-soft-teal'
                        }`}
                      >
                        <div>
                          <p className="font-bold text-sm text-on-surface">{appt.student?.name}</p>
                          <p className="text-xs font-mono text-on-surface-muted mt-0.5">
                            {new Date(appt.slot.startTime).toLocaleString()} &bull; {appt.status}
                          </p>
                        </div>
                        <div
                          className="flex flex-wrap gap-1.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {appt.status === 'REQUESTED' && (
                            <button
                              type="button"
                              onClick={() => handleUpdateApptStatus(appt.id, 'CONFIRMED')}
                              className="px-3 py-1.5 rounded-md bg-soft-teal text-[#00201C] text-xs font-bold cursor-pointer"
                            >
                              Confirm
                            </button>
                          )}
                          {appt.status === 'CONFIRMED' && (
                            <button
                              type="button"
                              onClick={() => handleUpdateApptStatus(appt.id, 'COMPLETED')}
                              className="px-3 py-1.5 rounded-md bg-lavender-tint text-[#130D58] text-xs font-bold cursor-pointer"
                            >
                              Complete
                            </button>
                          )}
                          {['REQUESTED', 'CONFIRMED'].includes(appt.status) && (
                            <button
                              type="button"
                              onClick={() => handleUpdateApptStatus(appt.id, 'CANCELLED')}
                              className="px-3 py-1.5 rounded-md bg-surface-subtle text-on-surface text-xs font-bold cursor-pointer"
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              {/* Consented Triage List */}
              <Card className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-base text-on-surface flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-teal-deep" />
                    <span>Consented Student Triage</span>
                  </h2>
                  <span className="text-xs text-on-surface-muted">Consented indicators only</span>
                </div>

                {triage.consentedTriage.length === 0 ? (
                  <p className="text-xs text-on-surface-muted">
                    No students have opted in to share assessment summaries right now.
                  </p>
                ) : (
                  <div className="flex flex-col gap-2.5">
                    {triage.consentedTriage.map((item) => (
                      <div
                        key={item.studentId}
                        className="p-3.5 rounded-lg bg-surface border border-outline-variant flex items-center justify-between gap-3"
                      >
                        <div>
                          <p className="font-bold text-sm text-on-surface">{item.studentName}</p>
                          <p className="text-xs text-on-surface-muted">
                            {item.latestAssessment.type}: {item.latestAssessment.indicativeBand}
                          </p>
                        </div>
                        <span className="px-2.5 py-1 rounded-full bg-teal-tint text-teal-deep text-xs font-bold">
                          Consented
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>

            {/* Right 5 cols: Selected Session Note + Availability Manager */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              <Card className="flex flex-col gap-3">
                <h2 className="font-bold text-base text-on-surface">Selected Appointment Detail</h2>
                {selectedAppt ? (
                  <>
                    <p className="font-bold text-sm text-on-surface">{selectedAppt.student?.name}</p>
                    <p className="text-xs font-mono text-on-surface-muted">
                      {new Date(selectedAppt.slot.startTime).toLocaleString()} &bull;{' '}
                      {selectedAppt.status}
                    </p>
                    <div className="rounded-lg bg-surface p-3.5 border border-outline-variant">
                      <p className="text-[11px] font-bold text-teal-deep flex items-center gap-1 mb-1">
                        <Lock className="w-3.5 h-3.5" />
                        <span>Decrypted Booking Note</span>
                      </p>
                      <p className="text-xs text-on-surface">
                        {selectedAppt.reason || 'No booking note provided by student.'}
                      </p>
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-on-surface-muted">
                    Click any appointment in your schedule to view details.
                  </p>
                )}
              </Card>

              <Card className="flex flex-col gap-4">
                <div>
                  <h2 className="font-bold text-base text-on-surface">Manage Availability Slots</h2>
                  <p className="text-xs text-on-surface-muted mt-0.5">
                    Add 45-minute open slots for students to book.
                  </p>
                </div>

                <form onSubmit={handleCreateSlot} className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="date"
                    required
                    value={dateInput}
                    onChange={(e) => setDateInput(e.target.value)}
                    className="px-3 py-2 rounded-lg bg-surface border border-outline-variant text-xs"
                  />
                  <input
                    type="time"
                    required
                    value={timeInput}
                    onChange={(e) => setTimeInput(e.target.value)}
                    className="px-3 py-2 rounded-lg bg-surface border border-outline-variant text-xs"
                  />
                  <button
                    type="submit"
                    className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-soft-teal text-[#00201C] hover:bg-teal-deep hover:text-white font-bold text-xs cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add 45-min Slot</span>
                  </button>
                </form>

                <div className="flex flex-col gap-2 max-h-64 overflow-y-auto">
                  {slots.length === 0 ? (
                    <p className="text-xs text-on-surface-muted">No slots created yet.</p>
                  ) : (
                    slots.map((slot) => (
                      <div
                        key={slot.id}
                        className="p-2.5 rounded-lg bg-surface border border-outline-variant flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="font-mono text-on-surface">
                          {new Date(slot.startTime).toLocaleString()}
                        </span>
                        {slot.isBooked ? (
                          <span className="px-2 py-0.5 rounded-full bg-lavender-tint text-[#130D58] font-bold text-[11px]">
                            Booked
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleDeleteSlot(slot.id)}
                            aria-label="Remove slot"
                            className="p-1 text-on-surface-muted hover:text-crisis-deep cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </Card>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
