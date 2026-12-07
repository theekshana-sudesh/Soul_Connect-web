// Screen 7: Moderated Peer Support Community.
// Supports anonymous posting ("Calm Otter" aliases), "Pending review" chip on own posts,
// Support reactions, anonymous comments, post reporting, and crisis-keyword escalation.

import { useEffect, useState } from 'react';
import { Shield, Heart, MessageCircle, Flag, Clock, CheckCircle2, Send } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import Card from '../components/ui/Card';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCrisis } from '../context/CrisisContext';

const TOPICS = ['Exam stress', 'Loneliness', 'Motivation', 'Sleep', 'General'];

export default function CommunityPage() {
  const { user } = useAuth();
  const { openCrisis } = useCrisis();

  const [posts, setPosts] = useState([]);
  const [title, setTitle] = useState('Exam stress');
  const [body, setBody] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(true);

  const [openCommentsFor, setOpenCommentsFor] = useState(null);
  const [commentText, setCommentText] = useState('');
  const [commentAnon, setCommentAnon] = useState(true);

  const [reportingPostId, setReportingPostId] = useState(null);
  const [reportReason, setReportReason] = useState('');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadPosts = async () => {
    try {
      const res = await apiClient.get('/posts');
      setPosts(res.data.posts);
    } catch (err) {
      setError('Unable to load community feed.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPosts();
  }, []);

  const handleCreatePost = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setSubmitting(true);

    try {
      const res = await apiClient.post('/posts', {
        title,
        body,
        isAnonymous,
      });
      setBody('');
      if (res.data.autoEscalated) {
        openCrisis();
        setMessage(
          'We noticed you may be going through a really hard time. Our Crisis Support Panel is open and a human counsellor has been alerted.'
        );
      } else {
        setMessage('Your post was submitted and is waiting for peer moderator review.');
      }
      await loadPosts();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not publish post.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReact = async (postId) => {
    try {
      const res = await apiClient.post(`/posts/${postId}/react`);
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? { ...p, hasReacted: res.data.reacted, supportCount: res.data.supportCount }
            : p
        )
      );
    } catch (err) {
      setError('Could not update reaction.');
    }
  };

  const handleAddComment = async (e, postId) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    try {
      const res = await apiClient.post(`/posts/${postId}/comments`, {
        body: commentText,
        isAnonymous: commentAnon,
      });
      setCommentText('');
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, comments: [...(p.comments || []), res.data.comment] } : p
        )
      );
    } catch (err) {
      setError(err.response?.data?.error || 'Could not post comment.');
    }
  };

  const handleReportSubmit = async (e, postId) => {
    e.preventDefault();
    setError('');
    try {
      const res = await apiClient.post(`/posts/${postId}/report`, { reason: reportReason });
      setReportingPostId(null);
      setReportReason('');
      setMessage(res.data.message);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not submit report.');
    }
  };

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto flex flex-col gap-6">
        <div>
          <h1 className="text-2xl font-bold text-on-surface">Peer Support Community</h1>
          <p className="text-sm text-on-surface-muted mt-0.5">
            A safe space to share what you&apos;re going through and encourage fellow students.
          </p>
        </div>

        {/* Kindness & Moderation Banner */}
        <div className="rounded-lg bg-lavender-tint border border-warm-lavender/60 p-4 flex items-center gap-3">
          <Shield className="w-5 h-5 text-lavender-deep shrink-0" />
          <p className="text-xs sm:text-sm text-[#130D58]">
            Be kind. Posts are reviewed by trained peer mentors before appearing to everyone, and
            anonymous posts hide your real name behind a calm alias.
          </p>
        </div>

        {/* Post Composer */}
        <Card className="flex flex-col gap-4">
          <h2 className="font-bold text-base text-on-surface">Share what&apos;s on your mind</h2>
          <form onSubmit={handleCreatePost} className="flex flex-col gap-4">
            <textarea
              rows={3}
              required
              minLength={5}
              maxLength={1500}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write a thought, question, or encouragement for other students..."
              className="w-full px-4 py-3 rounded-lg bg-surface text-on-surface border border-outline-variant focus:border-teal-deep focus:ring-2 focus:ring-soft-teal/40 focus:outline-none text-sm"
            />

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 cursor-pointer px-3.5 py-2 rounded-lg bg-teal-tint/60 border border-soft-teal/40">
                  <input
                    type="checkbox"
                    checked={isAnonymous}
                    onChange={(e) => setIsAnonymous(e.target.checked)}
                    className="rounded-sm border-outline-variant text-teal-deep focus:ring-soft-teal"
                  />
                  <span className="text-xs font-bold text-[#00201C]">
                    Post anonymously ({user?.anonymousAlias || 'Calm Alias'})
                  </span>
                </label>

                <select
                  aria-label="Topic"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="px-3.5 py-2 rounded-lg bg-surface text-on-surface border border-outline-variant text-xs font-bold focus:border-teal-deep"
                >
                  {TOPICS.map((topic) => (
                    <option key={topic} value={topic}>
                      {topic}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 rounded-lg bg-soft-teal text-[#00201C] hover:bg-teal-deep hover:text-white font-bold text-sm shadow-sm transition-colors disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Submitting...' : 'Post'}
              </button>
            </div>
          </form>
        </Card>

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

        {/* Feed */}
        {loading ? (
          <Card>
            <p className="text-sm text-on-surface-muted">Loading community posts...</p>
          </Card>
        ) : posts.length === 0 ? (
          <Card>
            <p className="text-sm text-on-surface-muted">
              No approved community posts yet. Share the first encouraging note above!
            </p>
          </Card>
        ) : (
          <div className="flex flex-col gap-4">
            {posts.map((post) => {
              const initials = post.displayAlias
                .split(' ')
                .map((w) => w[0])
                .join('')
                .slice(0, 2)
                .toUpperCase();
              const isApproved = post.status === 'APPROVED';

              return (
                <Card
                  key={post.id}
                  className={`flex flex-col gap-3 ${
                    post.status === 'PENDING' ? 'border-alert-amber' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="w-9 h-9 rounded-full bg-lavender-tint text-lavender-deep font-bold text-xs flex items-center justify-center shrink-0">
                        {initials}
                      </span>
                      <div>
                        <span className="font-bold text-sm text-on-surface">
                          {post.displayAlias}
                        </span>
                        <span className="text-xs text-on-surface-muted ml-2">
                          {new Date(post.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {post.status === 'PENDING' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-alert-amber-tint text-[#291800] text-xs font-bold">
                          <Clock className="w-3.5 h-3.5" />
                          Pending review
                        </span>
                      )}
                      {post.status === 'ESCALATED' && (
                        <span className="px-2.5 py-1 rounded-full bg-crisis-tint text-crisis-deep text-xs font-bold">
                          Sent for urgent care
                        </span>
                      )}
                      {post.status === 'REJECTED' && (
                        <span className="px-2.5 py-1 rounded-full bg-surface-subtle text-on-surface-muted text-xs font-bold">
                          Not published
                        </span>
                      )}

                      <span className="px-2.5 py-1 rounded-full bg-teal-tint text-[#00201C] text-xs font-bold">
                        {post.title}
                      </span>

                      {isApproved && !post.isMine && (
                        <button
                          type="button"
                          aria-label="Report post"
                          onClick={() =>
                            setReportingPostId(reportingPostId === post.id ? null : post.id)
                          }
                          className="p-1.5 rounded-full hover:bg-surface-subtle text-on-surface-muted cursor-pointer"
                        >
                          <Flag className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="text-sm text-on-surface leading-relaxed">{post.body}</p>

                  {post.moderationReason && post.isMine && post.status === 'REJECTED' && (
                    <p className="text-xs text-on-surface-muted bg-surface p-2.5 rounded-md border border-outline-variant">
                      Moderator note: {post.moderationReason}
                    </p>
                  )}

                  {isApproved && (
                    <div className="flex items-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => handleReact(post.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                          post.hasReacted
                            ? 'bg-soft-teal text-[#00201C]'
                            : 'bg-teal-tint/60 text-teal-deep hover:bg-teal-tint'
                        }`}
                      >
                        <Heart className="w-3.5 h-3.5" />
                        <span>Support ({post.supportCount})</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setOpenCommentsFor(openCommentsFor === post.id ? null : post.id)
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-subtle text-on-surface-muted hover:text-on-surface text-xs font-bold cursor-pointer"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>{post.comments?.length || 0} comments</span>
                      </button>
                    </div>
                  )}

                  {/* Report Inline Form */}
                  {reportingPostId === post.id && (
                    <form
                      onSubmit={(e) => handleReportSubmit(e, post.id)}
                      className="rounded-lg bg-alert-amber-tint/50 border border-alert-amber p-3 flex flex-col sm:flex-row gap-2"
                    >
                      <input
                        type="text"
                        required
                        minLength={3}
                        value={reportReason}
                        onChange={(e) => setReportReason(e.target.value)}
                        placeholder="Why are you flagging this post?"
                        className="flex-1 px-3 py-1.5 rounded-md bg-white border border-outline-variant text-xs"
                      />
                      <button
                        type="submit"
                        className="px-4 py-1.5 rounded-md bg-crisis-coral text-[#410007] font-bold text-xs cursor-pointer"
                      >
                        Submit Report
                      </button>
                    </form>
                  )}

                  {/* Comments Drawer */}
                  {openCommentsFor === post.id && isApproved && (
                    <div className="pt-3 border-t border-outline-variant flex flex-col gap-3">
                      {post.comments?.map((c) => (
                        <div
                          key={c.id}
                          className="rounded-lg bg-surface p-3 border border-outline-variant"
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-on-surface">{c.displayAlias}</span>
                            <span className="text-on-surface-muted">
                              {new Date(c.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          <p className="text-xs text-on-surface mt-1">{c.body}</p>
                        </div>
                      ))}

                      <form
                        onSubmit={(e) => handleAddComment(e, post.id)}
                        className="flex flex-col sm:flex-row gap-2"
                      >
                        <input
                          type="text"
                          required
                          value={commentText}
                          onChange={(e) => setCommentText(e.target.value)}
                          placeholder="Write a kind reply..."
                          className="flex-1 px-3 py-2 rounded-lg bg-surface border border-outline-variant text-xs"
                        />
                        <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-on-surface-muted cursor-pointer">
                          <input
                            type="checkbox"
                            checked={commentAnon}
                            onChange={(e) => setCommentAnon(e.target.checked)}
                          />
                          <span>Anonymous</span>
                        </label>
                        <button
                          type="submit"
                          className="inline-flex items-center justify-center gap-1 px-4 py-2 rounded-lg bg-soft-teal text-[#00201C] font-bold text-xs cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Reply</span>
                        </button>
                      </form>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
