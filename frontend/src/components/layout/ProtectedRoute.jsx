// Route guard component:
// 1. Redirects unauthenticated visitors to Landing/Login ('/')
// 2. Redirects users with the wrong role to their own dashboard
// 3. Optionally requires active privacy consent before entering sensitive student flows

import { Navigate } from 'react-router-dom';
import { useAuth, getHomePathForRole } from '../../context/AuthContext';

export default function ProtectedRoute({ children, allowedRoles, requireConsent = false }) {
  const { user, consent, hasActiveConsent, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center p-6">
        <div className="rounded-lg bg-surface-card border border-outline-variant px-6 py-4 text-on-surface-muted font-semibold">
          Loading your private space...
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getHomePathForRole(user.role, consent)} replace />;
  }

  if (requireConsent && user.role === 'student' && !hasActiveConsent) {
    return <Navigate to="/consent" replace />;
  }

  return children;
}
