// Peer Support Community & Moderation routes.
// PRIVACY RULE: Students never see another student's real identity on anonymous posts/comments.

const express = require('express');
const { z } = require('zod');
const prisma = require('../config/prisma');
const { requireAuth } = require('../middleware/auth');
const { requireRole } = require('../middleware/requireRole');
const { validateBody } = require('../middleware/validate');
const { generateAlias } = require('../utils/aliasGenerator');
const { logAudit } = require('../utils/auditLogger');
const { detectCrisisKeywords } = require('../services/crisisKeywords');

const router = express.Router();

const createPostSchema = z.object({
  title: z.string().trim().min(2, 'Please choose or enter a short topic.').max(120),
  body: z.string().trim().min(5, 'Please write at least a few words.').max(1500),
  isAnonymous: z.boolean().default(true),
});

const commentSchema = z.object({
  body: z.string().trim().min(1, 'Comment cannot be empty.').max(600),
  isAnonymous: z.boolean().default(true),
});

const reportSchema = z.object({
  reason: z.string().trim().min(3, 'Please provide a brief reason for reporting.').max(300),
});

const moderatePostSchema = z.object({
  action: z.enum(['APPROVE', 'REJECT', 'ESCALATE']),
  reason: z.string().trim().max(300).optional().nullable(),
});

// Strips all internal author identifiers so student anonymity is preserved in JSON responses
function sanitizeComment(comment, viewerId) {
  return {
    id: comment.id,
    postId: comment.postId,
    displayAlias: comment.displayAlias,
    isAnonymous: comment.isAnonymous,
    isMine: comment.authorId === viewerId,
    body: comment.body,
    createdAt: comment.createdAt,
  };
}

function sanitizePost(post, viewerId) {
  const supportCount = post.reactions ? post.reactions.length : 0;
  const hasReacted = post.reactions
    ? post.reactions.some((r) => r.userId === viewerId)
    : false;

  return {
    id: post.id,
    title: post.title,
    body: post.body,
    displayAlias: post.displayAlias,
    isAnonymous: post.isAnonymous,
    isMine: post.authorId === viewerId,
    status: post.status,
    moderationReason: post.authorId === viewerId ? post.moderationReason : null,
    supportCount,
    hasReacted,
    comments: (post.comments || []).map((c) => sanitizeComment(c, viewerId)),
    createdAt: post.createdAt,
  };
}

// GET /api/posts - Approved feed + current user's own pending/flagged posts
router.get('/posts', requireAuth, async (req, res) => {
  try {
    const posts = await prisma.post.findMany({
      where: {
        OR: [
          { status: 'APPROVED' },
          { authorId: req.user.id },
        ],
      },
      include: {
        reactions: { select: { userId: true } },
        comments: {
          where: { status: 'APPROVED' },
          orderBy: { createdAt: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 60,
    });

    return res.json({
      posts: posts.map((post) => sanitizePost(post, req.user.id)),
    });
  } catch (error) {
    console.error('Get posts error:', error);
    return res.status(500).json({ error: 'Unable to load community posts.' });
  }
});

// POST /api/posts - Student submits a post (starts PENDING, or ESCALATED if crisis keywords match)
router.post('/posts', requireAuth, requireRole('student'), validateBody(createPostSchema), async (req, res) => {
  try {
    const { title, body, isAnonymous } = req.body;
    const displayAlias = isAnonymous
      ? req.user.anonymousAlias || generateAlias()
      : req.user.name;

    const crisisCheck = detectCrisisKeywords(`${title} ${body}`);
    const initialStatus = crisisCheck.flagged ? 'ESCALATED' : 'PENDING';
    const autoReason = crisisCheck.flagged
      ? `Auto-flagged for urgent human review (matched crisis phrase: "${crisisCheck.matchedKeyword}")`
      : null;

    const result = await prisma.$transaction(async (tx) => {
      const post = await tx.post.create({
        data: {
          authorId: req.user.id,
          isAnonymous,
          displayAlias,
          title,
          body,
          status: initialStatus,
          moderationReason: autoReason,
        },
        include: {
          reactions: true,
          comments: true,
        },
      });

      let escalation = null;
      if (crisisCheck.flagged) {
        escalation = await tx.escalation.create({
          data: {
            studentId: req.user.id,
            sourceType: 'POST',
            sourceId: post.id,
            reason: autoReason,
            status: 'OPEN',
          },
        });
      }

      return { post, escalation };
    });

    if (result.escalation) {
      await logAudit({
        actorId: req.user.id,
        actorRole: req.user.role,
        action: 'POST_AUTO_ESCALATED',
        targetType: 'Escalation',
        targetId: result.escalation.id,
        details: autoReason,
      });
    }

    return res.status(201).json({
      post: sanitizePost(result.post, req.user.id),
      autoEscalated: crisisCheck.flagged,
    });
  } catch (error) {
    console.error('Create post error:', error);
    return res.status(500).json({ error: 'Unable to submit post.' });
  }
});

// POST /api/posts/:id/react - Toggle "Support" reaction on an approved post
router.post('/posts/:id/react', requireAuth, requireRole('student'), async (req, res) => {
  try {
    const postId = Number(req.params.id);
    const post = await prisma.post.findUnique({ where: { id: postId } });
    if (!post || post.status !== 'APPROVED') {
      return res.status(404).json({ error: 'Approved post not found.' });
    }

    const existing = await prisma.reaction.findUnique({
      where: { postId_userId: { postId, userId: req.user.id } },
    });

    let reacted;
    if (existing) {
      await prisma.reaction.delete({ where: { id: existing.id } });
      reacted = false;
    } else {
      await prisma.reaction.create({
        data: { postId, userId: req.user.id, type: 'SUPPORT' },
      });
      reacted = true;
    }

    const supportCount = await prisma.reaction.count({ where: { postId } });
    return res.json({ reacted, supportCount });
  } catch (error) {
    console.error('React error:', error);
    return res.status(500).json({ error: 'Unable to update support reaction.' });
  }
});

// POST /api/posts/:id/comments - Add a comment (supports anonymous alias)
router.post('/posts/:id/comments', requireAuth, requireRole('student'), validateBody(commentSchema), async (req, res) => {
  try {
    const postId = Number(req.params.id);
    const post = await prisma.post.findUnique({ where: { id: postId } });
    if (!post || post.status !== 'APPROVED') {
      return res.status(404).json({ error: 'Approved post not found.' });
    }

    const { body, isAnonymous } = req.body;
    const displayAlias = isAnonymous
      ? req.user.anonymousAlias || generateAlias()
      : req.user.name;

    const comment = await prisma.comment.create({
      data: {
        postId,
        authorId: req.user.id,
        isAnonymous,
        displayAlias,
        body,
      },
    });

    return res.status(201).json({
      comment: sanitizeComment(comment, req.user.id),
    });
  } catch (error) {
    console.error('Comment error:', error);
    return res.status(500).json({ error: 'Unable to post comment.' });
  }
});

// POST /api/posts/:id/report - Report/flag an approved post for moderator review
router.post('/posts/:id/report', requireAuth, requireRole('student'), validateBody(reportSchema), async (req, res) => {
  try {
    const postId = Number(req.params.id);
    const post = await prisma.post.findUnique({ where: { id: postId } });
    if (!post || post.status !== 'APPROVED') {
      return res.status(404).json({ error: 'Post not found.' });
    }

    const report = await prisma.postReport.create({
      data: {
        postId,
        reporterId: req.user.id,
        reason: req.body.reason,
      },
    });

    return res.status(201).json({
      report: { id: report.id, postId: report.postId, status: report.status },
      message: 'Post flagged for peer moderator review.',
    });
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(409).json({ error: 'You have already reported this post.' });
    }
    console.error('Report error:', error);
    return res.status(500).json({ error: 'Unable to report post.' });
  }
});

// GET /api/moderation/queue - Pending, escalated, or reported posts for moderators & admins
router.get('/moderation/queue', requireAuth, requireRole('moderator', 'admin'), async (req, res) => {
  try {
    const queue = await prisma.post.findMany({
      where: {
        OR: [
          { status: { in: ['PENDING', 'ESCALATED'] } },
          { reports: { some: { status: 'OPEN' } } },
        ],
      },
      include: {
        reports: {
          where: { status: 'OPEN' },
          select: { id: true, reason: true, createdAt: true },
        },
      },
      orderBy: [{ status: 'desc' }, { createdAt: 'asc' }],
    });

    const formatted = queue.map((p) => ({
      id: p.id,
      title: p.title,
      body: p.body,
      displayAlias: p.displayAlias,
      isAnonymous: p.isAnonymous,
      status: p.status,
      moderationReason: p.moderationReason,
      reports: p.reports,
      createdAt: p.createdAt,
    }));

    return res.json({ queue: formatted });
  } catch (error) {
    console.error('Moderation queue error:', error);
    return res.status(500).json({ error: 'Unable to load moderation queue.' });
  }
});

// PATCH /api/moderation/posts/:id - Moderator/Admin approves, rejects, or escalates a post
router.patch(
  '/moderation/posts/:id',
  requireAuth,
  requireRole('moderator', 'admin'),
  validateBody(moderatePostSchema),
  async (req, res) => {
    try {
      const postId = Number(req.params.id);
      const { action, reason } = req.body;

      const existing = await prisma.post.findUnique({ where: { id: postId } });
      if (!existing) {
        return res.status(404).json({ error: 'Post not found.' });
      }

      const statusMap = {
        APPROVE: 'APPROVED',
        REJECT: 'REJECTED',
        ESCALATE: 'ESCALATED',
      };
      const nextStatus = statusMap[action];

      const updated = await prisma.$transaction(async (tx) => {
        const post = await tx.post.update({
          where: { id: postId },
          data: {
            status: nextStatus,
            moderationReason: reason || existing.moderationReason,
            moderatedById: req.user.id,
          },
        });

        await tx.postReport.updateMany({
          where: { postId, status: 'OPEN' },
          data: { status: 'REVIEWED' },
        });

        if (action === 'ESCALATE') {
          const openEsc = await tx.escalation.findFirst({
            where: { sourceType: 'POST', sourceId: postId, status: { in: ['OPEN', 'ACKNOWLEDGED'] } },
          });
          if (!openEsc) {
            await tx.escalation.create({
              data: {
                studentId: existing.authorId,
                sourceType: 'POST',
                sourceId: postId,
                reason: reason || 'Escalated by peer moderator for counsellor review',
                status: 'OPEN',
              },
            });
          }
        }

        return post;
      });

      await logAudit({
        actorId: req.user.id,
        actorRole: req.user.role,
        action: `POST_${nextStatus}`,
        targetType: 'Post',
        targetId: updated.id,
        details: reason || null,
      });

      return res.json({
        post: {
          id: updated.id,
          status: updated.status,
          moderationReason: updated.moderationReason,
        },
      });
    } catch (error) {
      console.error('Moderate post error:', error);
      return res.status(500).json({ error: 'Unable to moderate post.' });
    }
  }
);

module.exports = router;
