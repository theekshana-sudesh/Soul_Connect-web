// Admin & Moderator Dashboard (Phase 1 shell — moderation queue in Phase 4, admin CRUD/overview in Phase 5).

import AppLayout from '../components/layout/AppLayout';
import Card from '../components/ui/Card';
import { useAuth } from '../context/AuthContext';

export default function AdminModerationPage() {
  const { user } = useAuth();

  return (
    <AppLayout>
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-2xl font-bold text-on-surface capitalize">
            {user?.role} Dashboard &mdash; {user?.name}
          </h1>
          <p className="text-sm text-on-surface-muted mt-1">
            Privacy-first oversight: administrators only see anonymised aggregate trends, never
            private mood notes or assessment answers.
          </p>
        </div>

        <Card>
          <h2 className="font-bold text-base text-on-surface">Ready for Phases 4 &amp; 5</h2>
          <p className="text-sm text-on-surface-muted mt-1">
            Moderation Queue (Phase 4) and User Management, Resource CRUD, Audit Logs, and
            Anonymised Overview stats (Phase 5) will plug directly into this role-protected view.
          </p>
        </Card>
      </div>
    </AppLayout>
  );
}
