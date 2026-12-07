// Screen 4: Step-by-step Self-Assessment Check-in (PHQ-9 & GAD-7).
// Shows one question per step with progress bar and opens the Crisis Panel immediately on escalation.

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Circle, Info } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import apiClient from '../api/client';
import { useCrisis } from '../context/CrisisContext';

export default function SelfAssessmentPage() {
  const navigate = useNavigate();
  const { openCrisis } = useCrisis();

  const [config, setConfig] = useState(null);
  const [selectedType, setSelectedType] = useState('PHQ9'); // 'PHQ9' | 'GAD7'
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadQuestions = async () => {
      try {
        const res = await apiClient.get('/assessments/questions');
        setConfig(res.data);
        setAnswers(Array(res.data.questionnaires.PHQ9.questions.length).fill(null));
      } catch (err) {
        setError('Could not load check-in questions.');
      } finally {
        setLoading(false);
      }
    };
    loadQuestions();
  }, []);

  const handleSwitchType = (type) => {
    if (!config) return;
    setSelectedType(type);
    setStepIndex(0);
    setError('');
    setAnswers(Array(config.questionnaires[type].questions.length).fill(null));
  };

  if (loading || !config) {
    return (
      <AppLayout>
        <div className="max-w-2xl mx-auto py-12 text-center text-sm text-on-surface-muted">
          Preparing your confidential check-in...
        </div>
      </AppLayout>
    );
  }

  const activeQuiz = config.questionnaires[selectedType];
  const totalQuestions = activeQuiz.questions.length;
  const currentQuestion = activeQuiz.questions[stepIndex];
  const currentAnswer = answers[stepIndex];
  const progressPct = Math.round(((stepIndex + 1) / totalQuestions) * 100);

  const handlePickOption = (val) => {
    const next = [...answers];
    next[stepIndex] = val;
    setAnswers(next);
    setError('');
  };

  const handleNextOrSubmit = async () => {
    if (currentAnswer === null || currentAnswer === undefined) {
      setError('Please choose one option to continue.');
      return;
    }

    if (stepIndex < totalQuestions - 1) {
      setStepIndex((prev) => prev + 1);
      return;
    }

    // Final step -> submit to backend
    setSubmitting(true);
    setError('');
    try {
      const res = await apiClient.post('/assessments', {
        type: selectedType,
        answers,
      });

      // ESCALATION RULE: open Crisis Panel immediately if triggered
      if (res.data.escalated) {
        openCrisis();
      }

      navigate('/results', { state: { latestResult: res.data } });
    } catch (err) {
      setError(err.response?.data?.error || 'Could not submit check-in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto flex flex-col gap-6 py-2">
        {/* Questionnaire Selector */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-on-surface">Self Check-in</h1>
            <p className="text-xs text-on-surface-muted mt-0.5">{activeQuiz.title}</p>
          </div>
          <div className="inline-flex p-1 rounded-lg bg-surface-subtle border border-outline-variant self-start">
            <button
              type="button"
              onClick={() => handleSwitchType('PHQ9')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                selectedType === 'PHQ9'
                  ? 'bg-surface-card text-on-surface shadow-sm'
                  : 'text-on-surface-muted'
              }`}
            >
              Mood &amp; Energy (PHQ-9)
            </button>
            <button
              type="button"
              onClick={() => handleSwitchType('GAD7')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                selectedType === 'GAD7'
                  ? 'bg-surface-card text-on-surface shadow-sm'
                  : 'text-on-surface-muted'
              }`}
            >
              Stress &amp; Worry (GAD-7)
            </button>
          </div>
        </div>

        {/* Progress Header */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-teal-deep">
              Question {stepIndex + 1} of {totalQuestions}
            </span>
            <span className="text-on-surface-muted">{progressPct}%</span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-surface-subtle overflow-hidden">
            <div
              className="h-full rounded-full bg-soft-teal transition-all duration-200"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Question Card */}
        <section className="bg-surface-card rounded-xl border border-outline-variant p-6 sm:p-8 shadow-soft flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <span className="text-xs text-on-surface-muted">{activeQuiz.subtitle}</span>
            <h2 className="text-xl sm:text-2xl font-bold text-on-surface leading-snug">
              {currentQuestion}
            </h2>
          </div>

          <div className="flex flex-col gap-3" role="radiogroup" aria-label="Frequency options">
            {config.frequencyOptions.map((opt) => {
              const selected = currentAnswer === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handlePickOption(opt.value)}
                  aria-checked={selected}
                  role="radio"
                  className={`w-full text-left p-4 rounded-lg border flex items-center justify-between gap-4 transition-colors cursor-pointer ${
                    selected
                      ? 'border-2 border-soft-teal bg-teal-tint/50'
                      : 'border-outline-variant bg-surface hover:border-soft-teal hover:bg-teal-tint/30'
                  }`}
                >
                  <div>
                    <p className="font-bold text-sm text-on-surface">{opt.label}</p>
                    <p className="text-xs text-on-surface-muted mt-0.5">{opt.hint}</p>
                  </div>
                  {selected ? (
                    <CheckCircle2 className="w-5 h-5 text-teal-deep shrink-0" />
                  ) : (
                    <Circle className="w-5 h-5 text-outline-variant shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {error && (
            <p className="text-xs font-bold text-crisis-deep bg-alert-amber-tint px-3 py-2 rounded-md">
              {error}
            </p>
          )}

          {/* Back / Next Controls */}
          <div className="flex items-center justify-between gap-4 pt-4 border-t border-outline-variant">
            <button
              type="button"
              disabled={stepIndex === 0}
              onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-surface-subtle text-on-surface hover:bg-outline-variant font-bold text-sm disabled:opacity-40 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={handleNextOrSubmit}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-soft-teal text-[#00201C] hover:bg-teal-deep hover:text-white font-bold text-sm shadow-sm transition-colors disabled:opacity-60 cursor-pointer"
            >
              <span>
                {submitting
                  ? 'Saving...'
                  : stepIndex === totalQuestions - 1
                    ? 'See indicative reflection'
                    : 'Next'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>

        <p className="text-xs text-on-surface-muted flex items-center justify-center gap-1.5 text-center">
          <Info className="w-4 h-4 text-lavender-deep shrink-0" />
          <span>
            This self-check-in provides supportive, indicative bands only and is never a medical
            diagnosis.
          </span>
        </p>
      </div>
    </AppLayout>
  );
}
