// Express application configuration.
// Kept separate from server.js so integration tests (Supertest) can import app directly.

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const healthRoutes = require('./routes/health.routes');
const authRoutes = require('./routes/auth.routes');
const consentRoutes = require('./routes/consent.routes');
const crisisRoutes = require('./routes/crisis.routes');
const moodRoutes = require('./routes/mood.routes');
const assessmentRoutes = require('./routes/assessment.routes');
const bookingRoutes = require('./routes/booking.routes');
const communityRoutes = require('./routes/community.routes');
const resourceRoutes = require('./routes/resource.routes');
const adminRoutes = require('./routes/admin.routes');

const app = express();

// Trust the first reverse proxy (required on Render for express-rate-limit IP detection)
app.set('trust proxy', 1);

// 1. Security HTTP headers
app.use(helmet());

// 2. CORS whitelist from environment variable (supports comma-separated origins + Vercel URLs)
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

if (process.env.VERCEL_URL) {
  allowedOrigins.push(`https://${process.env.VERCEL_URL}`);
}
if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
  allowedOrigins.push(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
}

app.use(
  cors({
    origin(origin, callback) {
      // Allow tools like curl/Postman/Supertest (no Origin header) or whitelisted browser origins
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);

// 3. Rate limiting to protect API endpoints from abuse (relaxed during automated Jest runs)
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 1000 : 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again shortly.' },
});
app.use('/api', apiLimiter);

// 4. Parse incoming JSON bodies (size limit prevents oversized payload attacks)
app.use(express.json({ limit: '100kb' }));

// 5. Routes
app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/consent', consentRoutes);
app.use('/api/crisis', crisisRoutes);
app.use('/api/moods', moodRoutes);
app.use('/api/assessments', assessmentRoutes);
app.use('/api/resources', resourceRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', bookingRoutes);
app.use('/api', communityRoutes);

// 6. 404 fallback for unknown API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({ error: 'API endpoint not found' });
});

// 7. Global error handler (never leaks stack traces in production)
app.use((err, req, res, next) => {
  const status = err.status || 500;
  res.status(status).json({
    error: err.message || 'Internal server error',
  });
});

module.exports = app;
