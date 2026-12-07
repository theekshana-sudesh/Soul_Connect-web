// Role-Based Access Control (RBAC) middleware.
// Example usage: router.get('/triage', requireAuth, requireRole('counsellor'), handler)

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'Access denied. You do not have permission for this action.',
      });
    }

    return next();
  };
}

module.exports = { requireRole };
