// Screen 3: Student Dashboard with Daily Mood Check-in, 7-day Recharts trend,
// latest check-in summary, and recommended wellbeing actions.

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  ClipboardCheck,
  Calendar,
  Users,
  BookOpen,
  TrendingUp,
  Lock,
} from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import Card from '../components/ui/Card';
import MoodPicker from '../components/ui/MoodPicker';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function StudentDashboard() {
  const { user, hasActiveConsent } = useAuth();
  const [moodData, setMoodData] = useState(null);
  const [assessmentSummary, setAssessmentSummary] = useState(null);
  const [nextReminder, setNextReminder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [savingMood, setSavingMood] = useState(false);

  const loadDashboard = async () => {
    try {
      const [moodRes, assessRes, apptRes] = await Promise.all([
        apiClient.get('/moods?days=7'),
        apiClient.get('/assessments/me'),
        apiClient.get('/appointments/me'),
      ]);
      setMoodData(moodRes.data);
      setAssessmentSummary(assessRes.data);
      setNextReminder(apptRes.data.nextReminder || null);
    } catch (err) {
      console.error('Dashboard load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleSaveMood = async (payload) => {
    setSavingMood(true);
    try {
      await apiClient.post('/moods', payload);
      const moodRes = await apiClient.get('/moods?days=7');
      setMoodData(moodRes.data);
    } finally {
      setSavingMood(false);
    }
  };

  const chartSeries = moodData?.trend?.dailySeries || [];
  const latestAssessment = assessmentSummary?.assessments?.[0] || null;

  return (
    <AppLayout>
      <div className="flex flex-col gap-6">
        {/* Daily Mood Check-in Card */}
        <Card className="p-6 sm:p-7 flex flex-col gap-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-on-surface">
                Hello, {user?.name}. How are you feeling today?
              </h1>
              <p className="text-sm text-on-surface-muted mt-1">
                Take a quiet moment to check in. Your personal notes stay encrypted and private.
              </p>
            </div>
            <Link
              to={hasActiveConsent ? '/assessment' : '/consent'}
              className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-teal-tint text-[#00201C] hover:bg-soft-teal font-bold text-xs transition-colors shrink-0"
            >
              <ClipboardCheck className="w-4 h-4" />
              <span>Take 2-min self check-in</span>
            </Link>
          </div>

          <MoodPicker onSave={handleSaveMood} saving={savingMood} />
        </Card>

        {/* Two-column row: 7-day Mood Chart + Next Support Step */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <Card className="lg:col-span-7 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-bold text-lg text-on-surface flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-teal-deep" />
                  <span>Your mood this week</span>
                </h2>
                <p className="text-xs text-on-surface-muted mt-0.5">
                  {moodData?.trend?.summaryText || 'Loading your weekly mood check-ins...'}
                </p>
              </div>
              <Link
                to="/results"
                className="text-xs font-bold text-teal-deep hover:underline shrink-0"
              >
                View 7 / 30 / 90-day trends
              </Link>
            </div>

            {loading ? (
              <div className="h-44 flex items-center justify-center text-sm text-on-surface-muted">
                Loading mood chart...
              </div>
            ) : chartSeries.length === 0 ? (
              <div className="h-44 rounded-lg bg-surface border border-dashed border-outline-variant flex flex-col items-center justify-center text-center p-4">
                <p className="text-sm font-bold text-on-surface">No mood entries this week yet</p>
                <p className="text-xs text-on-surface-muted mt-1">
                  Pick a mood above to start seeing your weekly pattern.
                </p>
              </div>
            ) : (
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartSeries} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="moodGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4FB3A5" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#4FB3A5" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="4 4" stroke="#D9E5E1" />
                    <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#55615E' }} />
                    <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fontSize: 12, fill: '#55615E' }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '12px',
                        borderColor: '#D9E5E1',
                        fontSize: '12px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="moodScore"
                      name="Mood (1-5)"
                      stroke="#006A60"
                      strokeWidth={2.5}
                      fill="url(#moodGradient)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          <Card className="lg:col-span-5 flex flex-col justify-between gap-4">
            <div>
              <h2 className="font-bold text-lg text-on-surface">
                {nextReminder ? 'Upcoming Appointment Reminder' : 'Recent Reflection & Next Step'}
              </h2>
              {nextReminder && (
                <div className="mt-3 rounded-lg bg-teal-tint/60 p-4 border border-soft-teal/40 flex flex-col gap-1">
                  <div className="flex items-center justify-between text-xs font-bold text-teal-deep">
                    <span>{nextReminder.counsellor?.name}</span>
                    <span>{nextReminder.status}</span>
                  </div>
                  <p className="text-xs font-mono text-on-surface mt-0.5">
                    {new Date(nextReminder.slot.startTime).toLocaleString()}
                  </p>
                </div>
              )}

              {latestAssessment ? (
                <div className="mt-3 rounded-lg bg-surface p-4 border border-outline-variant flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-lavender-tint text-[#130D58]">
                      {latestAssessment.type}
                    </span>
                    <span className="text-xs text-on-surface-muted">
                      {new Date(latestAssessment.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="font-bold text-sm text-on-surface mt-1">
                    {latestAssessment.indicativeBand}
                  </p>
                  <p className="text-xs text-on-surface-muted">
                    Indicative score: {latestAssessment.totalScore} (not a medical diagnosis).
                  </p>
                </div>
              ) : (
                <p className="text-sm text-on-surface-muted mt-2 leading-relaxed">
                  You haven&apos;t completed a guided self-reflection yet. A quick 2-minute check-in
                  helps track stress and sleep patterns over the semester.
                </p>
              )}

              {moodData?.entries?.[0]?.note && (
                <div className="mt-3 rounded-lg bg-teal-tint/40 p-3 border border-outline-variant flex items-start gap-2">
                  <Lock className="w-3.5 h-3.5 text-teal-deep shrink-0 mt-0.5" />
                  <p className="text-xs text-on-surface">
                    Latest private note: &ldquo;{moodData.entries[0].note}&rdquo;
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2.5 pt-2 border-t border-outline-variant">
              <Link
                to="/results"
                className="px-4 py-2 rounded-lg bg-soft-teal text-[#00201C] hover:bg-teal-deep hover:text-white font-bold text-xs transition-colors"
              >
                View Results &amp; Trends
              </Link>
              <Link
                to="/appointments"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-lavender-tint text-[#130D58] border border-warm-lavender font-bold text-xs"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Book Counsellor</span>
              </Link>
            </div>
          </Card>
        </div>

        {/* Recommended Resources & Community Highlights */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Card className="flex flex-col justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-full bg-alert-amber-tint text-[#291800] flex items-center justify-center shrink-0">
                <BookOpen className="w-5 h-5" />
              </span>
              <div>
                <h3 className="font-bold text-base text-on-surface">Recommended Self-Help</h3>
                <p className="text-xs text-on-surface-muted mt-1">
                  {assessmentSummary?.guidance?.[0]?.title || 'Daily Sleep & Study Pacing Guide'} —{' '}
                  {assessmentSummary?.guidance?.[0]?.description ||
                    'Explore calming breathing guides and exam-stress tips.'}
                </p>
              </div>
            </div>
            <Link
              to="/resources"
              className="self-start text-xs font-bold text-teal-deep hover:underline"
            >
              Open Resource Library &rarr;
            </Link>
          </Card>

          <Card className="flex flex-col justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-full bg-lavender-tint text-lavender-deep flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </span>
              <div>
                <h3 className="font-bold text-base text-on-surface">Moderated Peer Support</h3>
                <p className="text-xs text-on-surface-muted mt-1">
                  Connect gently with other Sri Lankan students under your private alias{' '}
                  <strong>{user?.anonymousAlias}</strong>.
                </p>
              </div>
            </div>
            <Link
              to="/community"
              className="self-start text-xs font-bold text-lavender-deep hover:underline"
            >
              Visit Peer Community &rarr;
            </Link>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
