// Health check route: verifies the Express server and PostgreSQL connection are working.

const express = require('express');
const prisma = require('../config/prisma');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    // Run a lightweight query to confirm PostgreSQL is reachable
    await prisma.$queryRaw`SELECT 1`;
    res.json({
      status: 'ok',
      service: 'SoulConnect API',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(503).json({
      status: 'error',
      service: 'SoulConnect API',
      database: 'disconnected',
      message: 'Could not reach PostgreSQL. Check DATABASE_URL in backend/.env.',
    });
  }
});

module.exports = router;
