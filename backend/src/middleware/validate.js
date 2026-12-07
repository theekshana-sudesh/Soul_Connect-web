// Reusable Zod request-body validation middleware.
// Rejects malformed requests early with clean 400 error messages.

function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const firstIssue = result.error.issues[0];
      return res.status(400).json({
        error: firstIssue ? firstIssue.message : 'Invalid request data',
        issues: result.error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      });
    }
    req.body = result.data;
    return next();
  };
}

module.exports = { validateBody };
