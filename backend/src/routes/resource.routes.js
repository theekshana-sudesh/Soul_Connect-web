// Curated Resource Library routes: search/filter, save favourites, mark helpful, and Admin CRUD.

const express = require('express');
const { z } = require('zod');
const prisma = require('../config/prisma');
const { requireAuth } = require('../middleware/auth');
const { requireRole } = require('../middleware/requireRole');
const { validateBody } = require('../middleware/validate');
const { logAudit } = require('../utils/auditLogger');

const router = express.Router();

const resourceSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters.').max(140),
  category: z.enum(['ARTICLE', 'EXERCISE', 'HELPLINE']),
  tags: z.array(z.string().trim().min(1)).default([]),
  summary: z.string().trim().min(5, 'Summary is required.').max(400),
  content: z.string().trim().min(5, 'Content is required.').max(5000),
  externalUrl: z.string().trim().url().optional().nullable().or(z.literal('')),
  phoneNumber: z.string().trim().max(40).optional().nullable(),
  isPublished: z.boolean().default(true),
});

// GET /api/resources?q=&category=&savedOnly=true
router.get('/', requireAuth, async (req, res) => {
  try {
    const q = (req.query.q || '').trim();
    const category = req.query.category;
    const savedOnly = req.query.savedOnly === 'true';
    const includeUnpublished = req.user.role === 'admin' && req.query.includeUnpublished === 'true';

    const where = {};
    if (!includeUnpublished) {
      where.isPublished = true;
    }
    if (category && ['ARTICLE', 'EXERCISE', 'HELPLINE'].includes(category)) {
      where.category = category;
    }
    if (q) {
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { summary: { contains: q, mode: 'insensitive' } },
        { content: { contains: q, mode: 'insensitive' } },
      ];
    }

    const [resources, userSaved] = await Promise.all([
      prisma.resource.findMany({
        where,
        orderBy: [{ category: 'asc' }, { helpfulCount: 'desc' }, { createdAt: 'desc' }],
      }),
      prisma.savedResource.findMany({
        where: { userId: req.user.id },
      }),
    ]);

    const savedMap = new Map(userSaved.map((s) => [s.resourceId, s]));

    let enriched = resources.map((r) => {
      const savedEntry = savedMap.get(r.id);
      return {
        ...r,
        isSaved: Boolean(savedEntry),
        markedHelpful: Boolean(savedEntry?.markedHelpful),
      };
    });

    if (savedOnly) {
      enriched = enriched.filter((r) => r.isSaved);
    }

    return res.json({ resources: enriched });
  } catch (error) {
    console.error('List resources error:', error);
    return res.status(500).json({ error: 'Unable to load resources.' });
  }
});

// GET /api/resources/saved/me
router.get('/saved/me', requireAuth, async (req, res) => {
  try {
    const saved = await prisma.savedResource.findMany({
      where: { userId: req.user.id },
      include: { resource: true },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({
      resources: saved.map((s) => ({
        ...s.resource,
        isSaved: true,
        markedHelpful: s.markedHelpful,
      })),
    });
  } catch (error) {
    return res.status(500).json({ error: 'Unable to load saved resources.' });
  }
});

// GET /api/resources/:id
router.get('/:id', requireAuth, async (req, res) => {
  try {
    const resourceId = Number(req.params.id);
    const resource = await prisma.resource.findUnique({ where: { id: resourceId } });
    if (!resource || (!resource.isPublished && req.user.role !== 'admin')) {
      return res.status(404).json({ error: 'Resource not found.' });
    }

    const saved = await prisma.savedResource.findUnique({
      where: { userId_resourceId: { userId: req.user.id, resourceId } },
    });

    return res.json({
      resource: {
        ...resource,
        isSaved: Boolean(saved),
        markedHelpful: Boolean(saved?.markedHelpful),
      },
    });
  } catch (error) {
    return res.status(500).json({ error: 'Unable to load resource.' });
  }
});

// POST /api/resources/:id/save - Toggle favourite
router.post('/:id/save', requireAuth, async (req, res) => {
  try {
    const resourceId = Number(req.params.id);
    const resource = await prisma.resource.findUnique({ where: { id: resourceId } });
    if (!resource) {
      return res.status(404).json({ error: 'Resource not found.' });
    }

    const existing = await prisma.savedResource.findUnique({
      where: { userId_resourceId: { userId: req.user.id, resourceId } },
    });

    if (existing) {
      await prisma.savedResource.delete({ where: { id: existing.id } });
      return res.json({ isSaved: false });
    }

    await prisma.savedResource.create({
      data: { userId: req.user.id, resourceId },
    });

    return res.json({ isSaved: true });
  } catch (error) {
    return res.status(500).json({ error: 'Unable to update saved status.' });
  }
});

// POST /api/resources/:id/helpful - Mark resource as helpful (increments helpfulCount once per user)
router.post('/:id/helpful', requireAuth, async (req, res) => {
  try {
    const resourceId = Number(req.params.id);
    const resource = await prisma.resource.findUnique({ where: { id: resourceId } });
    if (!resource) {
      return res.status(404).json({ error: 'Resource not found.' });
    }

    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.savedResource.findUnique({
        where: { userId_resourceId: { userId: req.user.id, resourceId } },
      });

      if (existing?.markedHelpful) {
        return { resource, alreadyMarked: true };
      }

      if (existing) {
        await tx.savedResource.update({
          where: { id: existing.id },
          data: { markedHelpful: true },
        });
      } else {
        await tx.savedResource.create({
          data: { userId: req.user.id, resourceId, markedHelpful: true },
        });
      }

      const updated = await tx.resource.update({
        where: { id: resourceId },
        data: { helpfulCount: { increment: 1 } },
      });

      return { resource: updated, alreadyMarked: false };
    });

    return res.json({
      helpfulCount: result.resource.helpfulCount,
      markedHelpful: true,
      alreadyMarked: result.alreadyMarked,
    });
  } catch (error) {
    console.error('Helpful rating error:', error);
    return res.status(500).json({ error: 'Unable to rate resource.' });
  }
});

// POST /api/resources - Admin creates resource
router.post('/', requireAuth, requireRole('admin'), validateBody(resourceSchema), async (req, res) => {
  try {
    const resource = await prisma.resource.create({
      data: {
        ...req.body,
        externalUrl: req.body.externalUrl || null,
        phoneNumber: req.body.phoneNumber || null,
      },
    });

    await logAudit({
      actorId: req.user.id,
      actorRole: req.user.role,
      action: 'RESOURCE_CREATED',
      targetType: 'Resource',
      targetId: resource.id,
      details: resource.title,
    });

    return res.status(201).json({ resource });
  } catch (error) {
    console.error('Create resource error:', error);
    return res.status(500).json({ error: 'Unable to create resource.' });
  }
});

// PATCH /api/resources/:id - Admin updates resource
router.patch('/:id', requireAuth, requireRole('admin'), validateBody(resourceSchema.partial()), async (req, res) => {
  try {
    const resourceId = Number(req.params.id);
    const updated = await prisma.resource.update({
      where: { id: resourceId },
      data: {
        ...req.body,
        externalUrl: req.body.externalUrl === '' ? null : req.body.externalUrl,
        phoneNumber: req.body.phoneNumber === '' ? null : req.body.phoneNumber,
      },
    });

    await logAudit({
      actorId: req.user.id,
      actorRole: req.user.role,
      action: 'RESOURCE_UPDATED',
      targetType: 'Resource',
      targetId: updated.id,
    });

    return res.json({ resource: updated });
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'Resource not found.' });
    }
    return res.status(500).json({ error: 'Unable to update resource.' });
  }
});

// DELETE /api/resources/:id - Admin deletes resource
router.delete('/:id', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const resourceId = Number(req.params.id);
    await prisma.resource.delete({ where: { id: resourceId } });

    await logAudit({
      actorId: req.user.id,
      actorRole: req.user.role,
      action: 'RESOURCE_DELETED',
      targetType: 'Resource',
      targetId: resourceId,
    });

    return res.json({ message: 'Resource deleted.' });
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'Resource not found.' });
    }
    return res.status(500).json({ error: 'Unable to delete resource.' });
  }
});

module.exports = router;
