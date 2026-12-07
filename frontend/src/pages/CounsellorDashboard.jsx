// Counsellor Dashboard (Phase 1 shell — full schedule, slots, and consented triage arrive in Phase 3).

import AppLayout from '../components/layout/AppLayout';
import Card from '../components/ui/Card';
import { useAuth } from '../context/AuthContext';

export default function CounsellorDashboard() {
  const { user } = useAuth();

  return (
    <AppLayout>
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-2xl font-bold text-on-surface">
            Counsellor Desk &mdash; {user?.name}
          </h1>
          <p className="text-sm text-on-surface-muted mt-1">
            Role-restricted workspace. Only consented student triage summaries and escalations will
            appear here.
          </p>
        </div>

        <Card>
          <h2 className="font-bold text-base text-on-surface">Ready for Phase 3</h2>
          <p className="text-sm text-on-surface-muted mt-1">
            In Phase 3, this dashboard will display your upcoming appointments, availability slot
            manager, and consented student triage + escalation alerts.
          </p>
        </Card>
      </div>
    </AppLayout>
  );
}
