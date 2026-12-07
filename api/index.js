// Vercel Serverless Function entry point.
// Routes all /api/* requests to the existing Express application without altering local dev.

const app = require('../backend/src/app');

module.exports = app;
