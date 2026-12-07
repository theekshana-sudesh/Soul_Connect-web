// Unit tests for Role-Based Access Control (requireRole middleware).
// Tests run without touching the database by mocking Express req, res, and next.

const { requireRole } = require('../../src/middleware/requireRole');

function createMockResponse() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

describe('requireRole middleware', () => {
  test('returns 401 when req.user is missing', () => {
    const middleware = requireRole('student');
    const req = {};
    const res = createMockResponse();
    const next = jest.fn();

    middleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'Authentication required.' });
    expect(next).not.toHaveBeenCalled();
  });

  test('returns 403 when user role is not in allowedRoles', () => {
    const middleware = requireRole('counsellor', 'admin');
    const req = { user: { id: 1, role: 'student' } };
    const res = createMockResponse();
    const next = jest.fn();

    middleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({
      error: 'Access denied. You do not have permission for this action.',
    });
    expect(next).not.toHaveBeenCalled();
  });

  test('calls next() when user role matches single allowed role', () => {
    const middleware = requireRole('student');
    const req = { user: { id: 2, role: 'student' } };
    const res = createMockResponse();
    const next = jest.fn();

    middleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });

  test('calls next() when user role matches one of multiple allowed roles', () => {
    const middleware = requireRole('moderator', 'admin');
    const req = { user: { id: 3, role: 'moderator' } };
    const res = createMockResponse();
    const next = jest.fn();

    middleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });
});
