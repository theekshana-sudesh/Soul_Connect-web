// Screen 10: Admin & Moderator Dashboard.
// Phase 4 implements the live Moderation Queue tab; Phase 5 adds Overview, Users, Resources, and Reports/Audit Logs.

import { useEffect, useState } from 'react';
import { CheckCircle2, ShieldAlert, Flag } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import Card from '../components/ui/Card';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function AdminModerationPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [tab, setTab] = useState(isAdmin ? 'moderation' : 'moderation');
  const [queue, setQueue] = useState([]);
  const [reasons, setReasons] = useState({});
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadQueue = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/moderation/queue');
      setQueue(res.data.queue);
    } catch (err) {
      setError('Unable to load moderation queue.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQueue();
  }, []);

  const handleModerate = async (postId, action) => {
    setError('');
    setMessage('');
    try {
      await apiClient.patch(`/moderation/posts/${postId}`, {
        action,
        reason: reasons[postId]?.trim() || null,
      });
      setMessage(`Post #${postId} marked as ${action}.`);
      await loadQueue();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not process moderation decision.');
    }
  };

  const tabs = isAdmin
    ? [
        { id: 'overview', label: 'Overview' },
        { id: 'moderation', label: `Moderation Queue (${queue.length})` },
        { id: 'users', label: 'Users' },
        { id: 'resources', label: 'Resources' },
        { id: 'reports', label: 'Reports & Audit' },
      ]
    : [{ id: 'moderation', label: `Moderation Queue (${queue.length})` }];

  return (
    <AppLayout>
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-2xl font-bold text-on-surface capitalize">
            {user?.role} Dashboard &mdash; {user?.name}
          </h1>
          <p className="text-sm text-on-surface-muted mt-1">
            Review peer posts safely and keep campus wellbeing governance anonymised.
          </p>
        </div>

        <div className="flex flex-wrap p-1.5 rounded-lg bg-surface-subtle gap-1 self-start">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                tab === t.id
                  ? 'bg-surface-card text-on-surface shadow-sm'
                  : 'text-on-surface-muted hover:text-on-surface'
              }`}
            >
              {t.label}
            </button>
          ))}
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

        {tab === 'moderation' ? (
          <Card className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-lg text-on-surface">Pending &amp; Reported Posts</h2>
              <span className="px-3 py-1 rounded-full bg-alert-amber-tint text-[#291800] text-xs font-bold">
                {queue.length} awaiting review
              </span>
            </div>

            {loading ? (
              <p className="text-sm text-on-surface-muted">Loading queue...</p>
            ) : queue.length === 0 ? (
              <p className="text-sm text-on-surface-muted">
                All caught up! No pending or reported posts right now.
              </p>
            ) : (
              <div className="flex flex-col gap-4">
                {queue.map((post) => (
                  <div
                    key={post.id}
                    className={`p-4 rounded-lg border flex flex-col gap-3 ${
                      post.status === 'ESCALATED'
                        ? 'bg-crisis-tint/40 border-crisis-coral'
                        : 'bg-surface border-outline-variant'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-bold text-sm text-on-surface">
                          {post.displayAlias}
                        </span>
                        <span className="ml-2 px-2 py-0.5 rounded-full bg-teal-tint text-[#00201C] text-[11px] font-bold">
                          {post.title}
                        </span>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          post.status === 'ESCALATED'
                            ? 'bg-crisis-coral text-[#410007]'
                            : 'bg-alert-amber-tint text-[#291800]'
                        }`}
                      >
                        {post.status}
                      </span>
                    </div>

                    <p className="text-sm text-on-surface">{post.body}</p>

                    {post.moderationReason && (
                      <p className="text-xs text-crisis-deep flex items-center gap-1.5">
                        <ShieldAlert className="w-4 h-4 shrink-0" />
                        <span>{post.moderationReason}</span>
                      </p>
                    )}

                    {post.reports?.length > 0 && (
                      <div className="rounded-md bg-alert-amber-tint/70 p-2.5 text-xs text-[#291800]">
                        <p className="font-bold flex items-center gap-1">
                          <Flag className="w-3.5 h-3.5" />
                          <span>Student Reports ({post.reports.length}):</span>
                        </p>
                        {post.reports.map((r) => (
                          <p key={r.id} className="mt-0.5">
                            &bull; {r.reason}
                          </p>
                        ))}
                      </div>
                    )}

                    <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-outline-variant">
                      <input
                        type="text"
                        value={reasons[post.id] || ''}
                        onChange={(e) =>
                          setReasons((prev) => ({ ...prev, [post.id]: e.target.value }))
                        }
                        placeholder="Optional moderation note / reason..."
                        className="flex-1 px-3 py-2 rounded-lg bg-white border border-outline-variant text-xs"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleModerate(post.id, 'APPROVE')}
                          className="px-3.5 py-2 rounded-lg bg-teal-tint text-[#00201C] hover:bg-soft-teal text-xs font-bold cursor-pointer"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleModerate(post.id, 'REJECT')}
                          className="px-3.5 py-2 rounded-lg bg-surface-subtle text-on-surface hover:bg-outline-variant text-xs font-bold cursor-pointer"
                        >
                          Reject
                        </button>
                        <button
                          type="button"
                          onClick={() => handleModerate(post.id, 'ESCALATE')}
                          className="px-3.5 py-2 rounded-lg bg-crisis-tint text-crisis-deep border border-crisis-coral hover:bg-crisis-coral hover:text-[#410007] text-xs font-bold cursor-pointer"
                        >
                          Escalate
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        ) : (
          <Card>
            <h2 className="font-bold text-base text-on-surface capitalize">{tab}</h2>
            <p className="text-sm text-on-surface-muted mt-1">
              Scheduled for Phase 5 (anonymised admin overview, user role management, resource CRUD,
              and audit log viewer).
            </p>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
