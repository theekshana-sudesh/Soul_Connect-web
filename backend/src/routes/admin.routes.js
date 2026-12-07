// Admin Governance routes: ANONYMISED aggregate overview, user role/status management,
// and security audit_logs viewer. Never returns private student notes or individual assessment answers.

const express = require('express');
const { z } = require('zod');
const prisma = require('../config/prisma');
const { requireAuth } = require('../middleware/auth');
const { requireRole } = require('../middleware/requireRole');
const { validateBody } = require('../middleware/validate');
const { logAudit } = require('../utils/auditLogger');

const router = express.Router();

const updateUserSchema = z.object({
  role: z.enum(['student', 'counsellor', 'moderator', 'admin']).optional(),
  isActive: z.boolean().optional(),
});

// GET /api/admin/overview - Strictly anonymised aggregate statistics only
router.get('/overview', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [
      roleGroups,
      activeUsersCount,
      moodAgg,
      assessmentBands,
      apptGroups,
      pendingPostsCount,
      openEscalationsCount,
      resourcesCount,
    ] = await Promise.all([
      prisma.user.groupBy({ by: ['role'], _count: { id: true } }),
      prisma.user.count({ where: { isActive: true } }),
      prisma.moodEntry.aggregate({
        where: { createdAt: { gte: sevenDaysAgo } },
        _count: { id: true },
        _avg: { moodScore: true },
      }),
      prisma.assessment.groupBy({
        by: ['indicativeBand'],
        _count: { id: true },
      }),
      prisma.appointment.groupBy({
        by: ['status'],
        _count: { id: true },
      }),
      prisma.post.count({ where: { status: { in: ['PENDING', 'ESCALATED'] } } }),
      prisma.escalation.count({ where: { status: { in: ['OPEN', 'ACKNOWLEDGED'] } } }),
      prisma.resource.count({ where: { isPublished: true } }),
    ]);

    const usersByRole = { student: 0, counsellor: 0, moderator: 0, admin: 0 };
    for (const g of roleGroups) {
      usersByRole[g.role] = g._count.id;
    }

    const appointmentsByStatus = { REQUESTED: 0, CONFIRMED: 0, COMPLETED: 0, CANCELLED: 0 };
    for (const a of apptGroups) {
      appointmentsByStatus[a.status] = a._count.id;
    }

    await logAudit({
      actorId: req.user.id,
      actorRole: req.user.role,
      action: 'ADMIN_VIEWED_OVERVIEW',
      targetType: 'AggregateReport',
    });

    return res.json({
      anonymised: true,
      usersByRole,
      activeUsersCount,
      checkInsLast7Days: moodAgg._count.id,
      averageMoodLast7Days: moodAgg._avg.moodScore
        ? Number(moodAgg._avg.moodScore.toFixed(1))
        : null,
      assessmentBands: assessmentBands.map((b) => ({
        band: b.indicativeBand,
        count: b._count.id,
      })),
      appointmentsByStatus,
      pendingModerationCount: pendingPostsCount,
      openEscalationsCount,
      publishedResourcesCount: resourcesCount,
    });
  } catch (error) {
    console.error('Admin overview error:', error);
    return res.status(500).json({ error: 'Unable to load anonymised overview.' });
  }
});

// GET /api/admin/users - Directory for role/active-status management (no health data)
router.get('/users', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'asc' },
    });

    return res.json({ users });
  } catch (error) {
    return res.status(500).json({ error: 'Unable to load user directory.' });
  }
});

// PATCH /api/admin/users/:id - Change user role or activate/deactivate account
router.patch('/users/:id', requireAuth, requireRole('admin'), validateBody(updateUserSchema), async (req, res) => {
  try {
    const targetId = Number(req.params.id);
    if (targetId === req.user.id && req.body.isActive === false) {
      return res.status(400).json({ error: 'You cannot deactivate your own admin account.' });
    }

    const updated = await prisma.user.update({
      where: { id: targetId },
      data: req.body,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    await logAudit({
      actorId: req.user.id,
      actorRole: req.user.role,
      action: 'ADMIN_UPDATED_USER',
      targetType: 'User',
      targetId: updated.id,
      details: `role=${updated.role}, isActive=${updated.isActive}`,
    });

    return res.json({ user: updated });
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'User not found.' });
    }
    return res.status(500).json({ error: 'Unable to update user.' });
  }
});

// GET /api/admin/audit-logs - View recent security audit trail
router.get('/audit-logs', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const logs = await prisma.auditLog.findMany({
      include: {
        actor: {
          select: { id: true, name: true, role: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    return res.json({ logs });
  } catch (error) {
    return res.status(500).json({ error: 'Unable to load audit logs.' });
  }
});

module.exports = router;
