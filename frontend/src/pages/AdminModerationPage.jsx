// Screen 10: Admin & Moderator Dashboard.
// Tabs: Overview (anonymised aggregates only), Moderation Queue, Users, Resources (CRUD), and Reports & Audit Logs.

import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ShieldAlert,
  Flag,
  Plus,
  Trash2,
  Edit3,
  Lock,
} from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import Card from '../components/ui/Card';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function AdminModerationPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [tab, setTab] = useState(isAdmin ? 'overview' : 'moderation');
  const [queue, setQueue] = useState([]);
  const [reasons, setReasons] = useState({});

  const [overview, setOverview] = useState(null);
  const [usersList, setUsersList] = useState([]);
  const [resourcesList, setResourcesList] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);

  // Admin Resource CRUD form state
  const [editingResourceId, setEditingResourceId] = useState(null);
  const [resForm, setResForm] = useState({
    title: '',
    category: 'ARTICLE',
    tags: '',
    summary: '',
    content: '',
    phoneNumber: '',
  });

  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadAll = async () => {
    setLoading(true);
    try {
      const queueRes = await apiClient.get('/moderation/queue');
      setQueue(queueRes.data.queue);

      if (isAdmin) {
        const [ovRes, uRes, rRes, lRes] = await Promise.all([
          apiClient.get('/admin/overview'),
          apiClient.get('/admin/users'),
          apiClient.get('/resources?includeUnpublished=true'),
          apiClient.get('/admin/audit-logs'),
        ]);
        setOverview(ovRes.data);
        setUsersList(uRes.data.users);
        setResourcesList(rRes.data.resources);
        setAuditLogs(lRes.data.logs);
      }
    } catch (err) {
      setError('Unable to load dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [isAdmin]);

  const handleModerate = async (postId, action) => {
    setError('');
    setMessage('');
    try {
      await apiClient.patch(`/moderation/posts/${postId}`, {
        action,
        reason: reasons[postId]?.trim() || null,
      });
      setMessage(`Post #${postId} marked as ${action}.`);
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not process moderation decision.');
    }
  };

  const handleUpdateUser = async (targetUserId, patch) => {
    setError('');
    setMessage('');
    try {
      await apiClient.patch(`/admin/users/${targetUserId}`, patch);
      setMessage('User updated and recorded in audit log.');
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update user.');
    }
  };

  const handleSaveResource = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    const payload = {
      title: resForm.title,
      category: resForm.category,
      tags: resForm.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      summary: resForm.summary,
      content: resForm.content,
      phoneNumber: resForm.phoneNumber.trim() || null,
      isPublished: true,
    };

    try {
      if (editingResourceId) {
        await apiClient.patch(`/resources/${editingResourceId}`, payload);
        setMessage('Resource updated.');
      } else {
        await apiClient.post('/resources', payload);
        setMessage('New resource published to library.');
      }
      setEditingResourceId(null);
      setResForm({
        title: '',
        category: 'ARTICLE',
        tags: '',
        summary: '',
        content: '',
        phoneNumber: '',
      });
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not save resource.');
    }
  };

  const handleDeleteResource = async (id) => {
    setError('');
    setMessage('');
    try {
      await apiClient.delete(`/resources/${id}`);
      setMessage('Resource removed.');
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not delete resource.');
    }
  };

  const startEditResource = (r) => {
    setEditingResourceId(r.id);
    setResForm({
      title: r.title,
      category: r.category,
      tags: (r.tags || []).join(', '),
      summary: r.summary,
      content: r.content,
      phoneNumber: r.phoneNumber || '',
    });
  };

  const tabs = isAdmin
    ? [
        { id: 'overview', label: 'Overview' },
        { id: 'moderation', label: `Moderation Queue (${queue.length})` },
        { id: 'users', label: `Users (${usersList.length})` },
        { id: 'resources', label: `Resources (${resourcesList.length})` },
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
            Review peer posts safely and view anonymised campus wellbeing totals only.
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

        {/* OVERVIEW TAB (Admin Only, Anonymised Aggregates) */}
        {tab === 'overview' && isAdmin && (
          <div className="flex flex-col gap-6">
            <div className="rounded-lg bg-teal-tint/50 border border-soft-teal/40 px-4 py-3 text-xs text-[#00201C] flex items-center gap-2">
              <Lock className="w-4 h-4 text-teal-deep shrink-0" />
              <span>
                Privacy protection active: only anonymised aggregate counts appear here. Personal
                mood notes and individual assessment responses are never exposed to admins.
              </span>
            </div>

            {loading || !overview ? (
              <Card>
                <p className="text-sm text-on-surface-muted">Loading anonymised overview...</p>
              </Card>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  <Card>
                    <p className="text-xs font-bold text-on-surface-muted">Active Accounts</p>
                    <p className="text-2xl font-bold text-on-surface mt-1">
                      {overview.activeUsersCount}
                    </p>
                    <p className="text-xs text-teal-deep mt-1">
                      Students: {overview.usersByRole.student} &bull; Counsellors:{' '}
                      {overview.usersByRole.counsellor}
                    </p>
                  </Card>

                  <Card>
                    <p className="text-xs font-bold text-on-surface-muted">
                      Mood Check-ins (7 Days)
                    </p>
                    <p className="text-2xl font-bold text-on-surface mt-1">
                      {overview.checkInsLast7Days}
                    </p>
                    <p className="text-xs text-on-surface-muted mt-1">
                      Avg mood:{' '}
                      {overview.averageMoodLast7Days
                        ? `${overview.averageMoodLast7Days} / 5`
                        : 'No entries yet'}
                    </p>
                  </Card>

                  <Card>
                    <p className="text-xs font-bold text-on-surface-muted">Appointments</p>
                    <p className="text-2xl font-bold text-on-surface mt-1">
                      {overview.appointmentsByStatus.REQUESTED +
                        overview.appointmentsByStatus.CONFIRMED +
                        overview.appointmentsByStatus.COMPLETED}
                    </p>
                    <p className="text-xs text-on-surface-muted mt-1">
                      Requested: {overview.appointmentsByStatus.REQUESTED} &bull; Confirmed:{' '}
                      {overview.appointmentsByStatus.CONFIRMED}
                    </p>
                  </Card>

                  <Card>
                    <p className="text-xs font-bold text-on-surface-muted">
                      Open Safety &amp; Queue
                    </p>
                    <p className="text-2xl font-bold text-crisis-deep mt-1">
                      {overview.openEscalationsCount}
                    </p>
                    <p className="text-xs text-on-surface-muted mt-1">
                      Pending posts: {overview.pendingModerationCount}
                    </p>
                  </Card>
                </div>

                <Card className="flex flex-col gap-3">
                  <h2 className="font-bold text-base text-on-surface">
                    Anonymised Indicative Assessment Distribution
                  </h2>
                  {overview.assessmentBands.length === 0 ? (
                    <p className="text-xs text-on-surface-muted">No assessments recorded yet.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                      {overview.assessmentBands.map((b) => (
                        <div
                          key={b.band}
                          className="p-3.5 rounded-lg bg-surface border border-outline-variant flex items-center justify-between"
                        >
                          <span className="text-xs font-bold text-on-surface">{b.band}</span>
                          <span className="font-mono text-sm font-bold text-teal-deep">
                            {b.count}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              </>
            )}
          </div>
        )}

        {/* MODERATION QUEUE TAB */}
        {tab === 'moderation' && (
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
        )}

        {/* USERS TAB */}
        {tab === 'users' && isAdmin && (
          <Card className="flex flex-col gap-4 overflow-x-auto">
            <h2 className="font-bold text-lg text-on-surface">User Role &amp; Status Management</h2>
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-outline-variant text-on-surface-muted text-xs">
                  <th className="py-2.5 pr-4">Name &amp; Email</th>
                  <th className="py-2.5 pr-4">Role</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {usersList.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 pr-4">
                      <p className="font-bold text-on-surface">{u.name}</p>
                      <p className="text-xs text-on-surface-muted">{u.email}</p>
                    </td>
                    <td className="py-3 pr-4">
                      <select
                        aria-label={`Role for ${u.name}`}
                        value={u.role}
                        onChange={(e) => handleUpdateUser(u.id, { role: e.target.value })}
                        className="px-2.5 py-1.5 rounded-md bg-surface border border-outline-variant text-xs font-bold"
                      >
                        <option value="student">student</option>
                        <option value="counsellor">counsellor</option>
                        <option value="moderator">moderator</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                          u.isActive
                            ? 'bg-teal-tint text-teal-deep'
                            : 'bg-surface-subtle text-on-surface-muted'
                        }`}
                      >
                        {u.isActive ? 'Active' : 'Deactivated'}
                      </span>
                    </td>
                    <td className="py-3">
                      <button
                        type="button"
                        disabled={u.id === user.id}
                        onClick={() => handleUpdateUser(u.id, { isActive: !u.isActive })}
                        className="px-3 py-1.5 rounded-md bg-surface-subtle hover:bg-outline-variant text-xs font-bold disabled:opacity-40 cursor-pointer"
                      >
                        {u.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}

        {/* RESOURCES CRUD TAB */}
        {tab === 'resources' && isAdmin && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <Card className="lg:col-span-5 flex flex-col gap-4">
              <h2 className="font-bold text-base text-on-surface">
                {editingResourceId ? 'Edit Resource' : 'Add New Resource'}
              </h2>
              <form onSubmit={handleSaveResource} className="flex flex-col gap-3">
                <input
                  type="text"
                  required
                  value={resForm.title}
                  onChange={(e) => setResForm({ ...resForm, title: e.target.value })}
                  placeholder="Resource title"
                  className="px-3.5 py-2 rounded-lg bg-surface border border-outline-variant text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={resForm.category}
                    onChange={(e) => setResForm({ ...resForm, category: e.target.value })}
                    className="px-3 py-2 rounded-lg bg-surface border border-outline-variant text-xs font-bold"
                  >
                    <option value="ARTICLE">ARTICLE</option>
                    <option value="EXERCISE">EXERCISE</option>
                    <option value="HELPLINE">HELPLINE</option>
                  </select>
                  <input
                    type="text"
                    value={resForm.phoneNumber}
                    onChange={(e) => setResForm({ ...resForm, phoneNumber: e.target.value })}
                    placeholder="Phone (if helpline)"
                    className="px-3 py-2 rounded-lg bg-surface border border-outline-variant text-xs"
                  />
                </div>
                <input
                  type="text"
                  value={resForm.tags}
                  onChange={(e) => setResForm({ ...resForm, tags: e.target.value })}
                  placeholder="Tags (comma separated, e.g. sleep, exam stress)"
                  className="px-3.5 py-2 rounded-lg bg-surface border border-outline-variant text-xs"
                />
                <input
                  type="text"
                  required
                  value={resForm.summary}
                  onChange={(e) => setResForm({ ...resForm, summary: e.target.value })}
                  placeholder="Short summary"
                  className="px-3.5 py-2 rounded-lg bg-surface border border-outline-variant text-xs"
                />
                <textarea
                  rows={4}
                  required
                  value={resForm.content}
                  onChange={(e) => setResForm({ ...resForm, content: e.target.value })}
                  placeholder="Full guide steps or helpline details..."
                  className="px-3.5 py-2 rounded-lg bg-surface border border-outline-variant text-xs"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-soft-teal text-[#00201C] font-bold text-xs cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{editingResourceId ? 'Update Resource' : 'Publish Resource'}</span>
                  </button>
                  {editingResourceId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingResourceId(null);
                        setResForm({
                          title: '',
                          category: 'ARTICLE',
                          tags: '',
                          summary: '',
                          content: '',
                          phoneNumber: '',
                        });
                      }}
                      className="px-4 py-2 rounded-lg bg-surface-subtle text-xs font-bold cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </Card>

            <Card className="lg:col-span-7 flex flex-col gap-3">
              <h2 className="font-bold text-base text-on-surface">
                Published Resources ({resourcesList.length})
              </h2>
              {resourcesList.length === 0 ? (
                <p className="text-xs text-on-surface-muted">No resources added yet.</p>
              ) : (
                <div className="flex flex-col gap-2.5 max-h-[460px] overflow-y-auto">
                  {resourcesList.map((r) => (
                    <div
                      key={r.id}
                      className="p-3 rounded-lg bg-surface border border-outline-variant flex items-center justify-between gap-3"
                    >
                      <div>
                        <p className="font-bold text-xs text-on-surface">{r.title}</p>
                        <p className="text-[11px] text-on-surface-muted">
                          {r.category} &bull; {r.helpfulCount} helpful
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => startEditResource(r)}
                          aria-label="Edit resource"
                          className="p-1.5 text-teal-deep hover:bg-teal-tint rounded-md cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteResource(r.id)}
                          aria-label="Delete resource"
                          className="p-1.5 text-crisis-deep hover:bg-crisis-tint rounded-md cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        )}

        {/* REPORTS & AUDIT LOGS TAB */}
        {tab === 'reports' && isAdmin && (
          <Card className="flex flex-col gap-4 overflow-x-auto">
            <div>
              <h2 className="font-bold text-lg text-on-surface">Security &amp; Sensitive-Read Audit Log</h2>
              <p className="text-xs text-on-surface-muted mt-0.5">
                Records sensitive data access (triage views, appointment notes), consent changes,
                escalations, and admin updates.
              </p>
            </div>
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-outline-variant text-on-surface-muted">
                  <th className="py-2 pr-4">Time</th>
                  <th className="py-2 pr-4">Actor</th>
                  <th className="py-2 pr-4">Action</th>
                  <th className="py-2 pr-4">Target</th>
                  <th className="py-2">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-2.5 pr-4 font-mono whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="py-2.5 pr-4">
                      {log.actor?.name || 'System'} ({log.actorRole})
                    </td>
                    <td className="py-2.5 pr-4 font-bold text-teal-deep">{log.action}</td>
                    <td className="py-2.5 pr-4">
                      {log.targetType} {log.targetId ? `#${log.targetId}` : ''}
                    </td>
                    <td className="py-2.5 text-on-surface-muted">{log.details || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
