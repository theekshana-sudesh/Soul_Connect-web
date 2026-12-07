// Reusable 1-5 daily mood check-in picker with optional encrypted note input.

import { useState } from 'react';
import { CheckCircle2, Lock } from 'lucide-react';

const MOOD_OPTIONS = [
  { score: 5, label: 'Calm', emoji: '😊' },
  { score: 4, label: 'Okay', emoji: '🙂' },
  { score: 3, label: 'Tired', emoji: '😐' },
  { score: 2, label: 'Stressed', emoji: '😟' },
  { score: 1, label: 'Overwhelmed', emoji: '😔' },
];

export default function MoodPicker({ onSave, saving = false }) {
  const [selectedScore, setSelectedScore] = useState(4);
  const [note, setNote] = useState('');
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSavedMsg('');
    setError('');
    try {
      await onSave({ moodScore: selectedScore, note: note.trim() || null });
      setNote('');
      setSavedMsg('Check-in saved privately.');
      setTimeout(() => setSavedMsg(''), 3500);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not save mood check-in.');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3" role="group" aria-label="Mood check-in">
        {MOOD_OPTIONS.map((item) => {
          const isSelected = selectedScore === item.score;
          return (
            <button
              key={item.score}
              type="button"
              onClick={() => setSelectedScore(item.score)}
              aria-pressed={isSelected}
              className={`flex flex-col items-center gap-1.5 p-3.5 rounded-lg border transition-colors cursor-pointer ${
                isSelected
                  ? 'border-2 border-soft-teal bg-teal-tint/60'
                  : 'border-outline-variant bg-surface hover:border-soft-teal hover:bg-teal-tint/30'
              }`}
            >
              <span className="text-2xl" aria-hidden="true">
                {item.emoji}
              </span>
              <span className="font-bold text-xs text-on-surface">{item.label}</span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 flex items-center">
          <Lock className="w-4 h-4 text-teal-deep absolute left-3.5 pointer-events-none" />
          <input
            type="text"
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Add an optional note (AES-256 encrypted, only you see this)..."
            className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-surface text-on-surface border border-outline-variant focus:border-teal-deep focus:ring-2 focus:ring-soft-teal/40 focus:outline-none text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 rounded-lg bg-soft-teal text-[#00201C] hover:bg-teal-deep hover:text-white font-bold text-sm transition-colors disabled:opacity-60 cursor-pointer shrink-0"
        >
          {saving ? 'Saving...' : 'Save check-in'}
        </button>
      </div>

      {savedMsg && (
        <p className="text-xs font-bold text-teal-deep flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4" />
          <span>{savedMsg}</span>
        </p>
      )}
      {error && <p className="text-xs font-bold text-crisis-deep">{error}</p>}
    </form>
  );
}
