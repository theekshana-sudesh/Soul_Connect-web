// Security audit trail helper.
// Logs sensitive actions (e.g., consent changes, viewing consented triage data, role changes)
// into the audit_logs table without blocking the main request if logging fails.

const prisma = require('../config/prisma');

async function logAudit({ actorId = null, actorRole, action, targetType, targetId = null, details = null }) {
  try {
    await prisma.auditLog.create({
      data: {
        actorId,
        actorRole,
        action,
        targetType,
        targetId,
        details,
      },
    });
  } catch (err) {
    // Keep audit logging non-fatal, but record in server console for troubleshooting
    console.error('Audit log error:', err.message);
  }
}

module.exports = { logAudit };
