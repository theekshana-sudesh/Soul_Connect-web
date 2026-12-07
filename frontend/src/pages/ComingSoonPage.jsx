// Temporary placeholder for routes being built in Phases 2-5 so navigation links never 404.

import { Link } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout';
import Card from '../components/ui/Card';
import { useAuth, getHomePathForRole } from '../context/AuthContext';

export default function ComingSoonPage({ title, phaseNote }) {
  const { user, consent } = useAuth();

  return (
    <AppLayout>
      <Card className="max-w-xl mx-auto flex flex-col gap-3">
        <h1 className="text-xl font-bold text-on-surface">{title}</h1>
        <p className="text-sm text-on-surface-muted">{phaseNote}</p>
        <Link
          to={getHomePathForRole(user?.role, consent)}
          className="self-start mt-2 px-4 py-2 rounded-lg bg-soft-teal text-[#00201C] font-bold text-xs"
        >
          Back to dashboard
        </Link>
      </Card>
    </AppLayout>
  );
}
