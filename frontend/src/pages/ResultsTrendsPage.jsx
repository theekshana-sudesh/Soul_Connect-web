// Screen 5: Indicative Results & 7 / 30 / 90-Day Mood Trends.
// Never uses diagnostic wording; displays high-risk banner + Crisis Panel CTA when escalated.

import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Info, Heart, Calendar, BookOpen, Lock } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import Card from '../components/ui/Card';
import apiClient from '../api/client';
import { useCrisis } from '../context/CrisisContext';

export default function ResultsTrendsPage() {
  const location = useLocation();
  const { openCrisis } = useCrisis();

  const [days, setDays] = useState(30);
  const [moodData, setMoodData] = useState(null);
  const [assessData, setAssessData] = useState(null);
  const [loading, setLoading] = useState(true);

  const submittedResult = location.state?.latestResult || null;

  useEffect(() => {
    const loadResults = async () => {
      setLoading(true);
      try {
        const [moodRes, assessRes] = await Promise.all([
          apiClient.get(`/moods?days=${days}`),
          apiClient.get('/assessments/me'),
        ]);
        setMoodData(moodRes.data);
        setAssessData(assessRes.data);
      } catch (err) {
        console.error('Results load error:', err);
      } finally {
        setLoading(false);
      }
    };
    loadResults();
  }, [days]);

  const latestAssessment = submittedResult?.assessment || assessData?.assessments?.[0] || null;
  const latestScoring = submittedResult?.scoring || assessData?.latestScoring || null;
  const guidance = submittedResult?.guidance || assessData?.guidance || [];
  const isHighRisk = Boolean(
    submittedResult?.escalated ||
      latestScoring?.shouldEscalate ||
      latestScoring?.bandLevel === 'severe' ||
      (latestAssessment?.item9Score || 0) > 0
  );

  const series = moodData?.trend?.dailySeries || [];

  return (
    <AppLayout>
      <div className="flex flex-col gap-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-on-surface">
              Your check-in results &amp; mood trends
            </h1>
            <p className="text-sm text-on-surface-muted mt-0.5">
              A gentle look at how things have felt over time.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-lavender-tint text-[#130D58] font-bold text-xs self-start">
            <Info className="w-4 h-4" />
            This is not a diagnosis.
          </span>
        </div>

        {/* High-Risk Banner */}
        {isHighRisk && (
          <section className="rounded-lg bg-crisis-tint border border-crisis-coral p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-full bg-crisis-coral text-[#410007] inline-flex items-center justify-center shrink-0">
                <Heart className="w-5 h-5" />
              </span>
              <div>
                <h2 className="font-bold text-base text-[#410007]">
                  We&apos;re concerned about you. Would you like to speak to a counsellor now?
                </h2>
                <p className="text-xs text-[#410007] mt-1">
                  Your check-in has been flagged for supportive follow-up by a human campus
                  counsellor. Confidential helplines are also available 24/7.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={openCrisis}
              className="shrink-0 px-5 py-2.5 rounded-lg bg-crisis-coral text-[#410007] hover:bg-crisis-deep hover:text-white font-bold text-sm shadow-sm transition-colors cursor-pointer"
            >
              Speak to a counsellor now
            </button>
          </section>
        )}

        {/* Latest Indicative Result + Past Check-ins */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <Card className="lg:col-span-7 flex flex-col justify-between gap-4">
            {latestAssessment ? (
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="px-3 py-1 rounded-full bg-alert-amber-tint text-[#291800] font-bold text-xs">
                    {latestAssessment.indicativeBand}
                  </span>
                  <span className="font-mono text-xs text-on-surface-muted">
                    {latestAssessment.type} &bull; Score {latestAssessment.totalScore} /{' '}
                    {latestAssessment.type === 'PHQ9' ? 27 : 21}
                  </span>
                </div>
                <p className="text-base font-bold text-on-surface">
                  {latestScoring?.supportMessage ||
                    'Remember: these indicators help you reflect on patterns and are not a medical diagnosis.'}
                </p>
              </div>
            ) : (
              <div>
                <h2 className="font-bold text-lg text-on-surface">No self-assessments yet</h2>
                <p className="text-sm text-on-surface-muted mt-1">
                  Complete a quick 2-minute PHQ-9 or GAD-7 check-in to see indicative guidance here.
                </p>
              </div>
            )}

            <div className="flex flex-wrap gap-3 pt-3 border-t border-outline-variant">
              <Link
                to="/assessment"
                className="px-4 py-2.5 rounded-lg bg-soft-teal text-[#00201C] hover:bg-teal-deep hover:text-white font-bold text-xs transition-colors"
              >
                New Self Check-in
              </Link>
              <Link
                to="/appointments"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-lavender-tint text-[#130D58] border border-warm-lavender font-bold text-xs"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Book a counsellor</span>
              </Link>
              <Link
                to="/resources"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-surface-subtle text-on-surface font-bold text-xs"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Browse resources</span>
              </Link>
            </div>
          </Card>

          <Card className="lg:col-span-5 flex flex-col gap-3">
            <h2 className="font-bold text-base text-on-surface">Past Check-ins</h2>
            {!assessData?.assessments?.length ? (
              <p className="text-xs text-on-surface-muted">No completed check-ins recorded yet.</p>
            ) : (
              <div className="flex flex-col gap-2.5 max-h-56 overflow-y-auto pr-1">
                {assessData.assessments.slice(0, 6).map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-lg bg-surface border border-outline-variant flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="font-bold text-xs text-on-surface">{item.indicativeBand}</p>
                      <p className="text-[11px] text-on-surface-muted">
                        {item.type} &bull; {new Date(item.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <span className="font-mono text-xs font-bold text-teal-deep">
                      {item.totalScore}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* 7 / 30 / 90-Day Mood Trend Chart */}
        <Card className="flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-lg text-on-surface">Mood Trend Over Time</h2>
              <p className="text-xs text-on-surface-muted mt-0.5">
                {moodData?.trend?.averageMood
                  ? `Average mood: ${moodData.trend.averageMood}/5 across ${moodData.trend.entryCount} check-ins — ${moodData.trend.summaryText}`
                  : moodData?.trend?.summaryText || 'Loading mood history...'}
              </p>
            </div>

            <div className="inline-flex p-1 rounded-lg bg-surface-subtle border border-outline-variant self-start">
              {[7, 30, 90].map((windowDays) => (
                <button
                  key={windowDays}
                  type="button"
                  onClick={() => setDays(windowDays)}
                  className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                    days === windowDays
                      ? 'bg-surface-card text-on-surface shadow-sm'
                      : 'text-on-surface-muted hover:text-on-surface'
                  }`}
                >
                  {windowDays} Days
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="h-56 flex items-center justify-center text-sm text-on-surface-muted">
              Loading trend chart...
            </div>
          ) : series.length === 0 ? (
            <div className="h-56 rounded-lg bg-surface border border-dashed border-outline-variant flex items-center justify-center text-sm text-on-surface-muted">
              No mood check-ins logged in the last {days} days.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={series} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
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
                  <Line
                    type="monotone"
                    dataKey="moodScore"
                    name="Average Mood"
                    stroke="#8E8CD8"
                    strokeWidth={3}
                    dot={{ r: 4, fill: '#58569E' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        {/* Tailored Guidance + Recent Private Notes */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="flex flex-col gap-3">
            <h2 className="font-bold text-base text-on-surface">Recommended For You</h2>
            <div className="flex flex-col gap-2.5">
              {guidance.map((item) => (
                <Link
                  key={item.title}
                  to={item.actionPath}
                  className="p-3.5 rounded-lg bg-surface border border-outline-variant hover:border-soft-teal transition-colors"
                >
                  <span className="text-[11px] font-bold text-teal-deep uppercase">
                    {item.category}
                  </span>
                  <p className="font-bold text-sm text-on-surface mt-0.5">{item.title}</p>
                  <p className="text-xs text-on-surface-muted mt-0.5">{item.description}</p>
                </Link>
              ))}
            </div>
          </Card>

          <Card className="flex flex-col gap-3">
            <h2 className="font-bold text-base text-on-surface flex items-center gap-2">
              <Lock className="w-4 h-4 text-teal-deep" />
              <span>Your Private Mood Notes</span>
            </h2>
            {!moodData?.entries?.some((e) => e.note) ? (
              <p className="text-xs text-on-surface-muted">
                Optional notes you attach to daily mood check-ins are encrypted with AES-256 and
                shown only to you here.
              </p>
            ) : (
              <div className="flex flex-col gap-2 max-h-56 overflow-y-auto">
                {moodData.entries
                  .filter((e) => e.note)
                  .slice(0, 6)
                  .map((entry) => (
                    <div
                      key={entry.id}
                      className="p-3 rounded-lg bg-surface border border-outline-variant"
                    >
                      <div className="flex items-center justify-between text-[11px] text-on-surface-muted">
                        <span>Mood {entry.moodScore}/5</span>
                        <span>{new Date(entry.createdAt).toLocaleDateString()}</span>
                      </div>
                      <p className="text-xs text-on-surface mt-1">{entry.note}</p>
                    </div>
                  ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
