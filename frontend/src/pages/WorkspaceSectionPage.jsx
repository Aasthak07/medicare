import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { getDashboardPathForRole, useAuth } from '../context/AuthContext.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';

export function WorkspaceSectionPage({ title, description }) {
  const { user } = useAuth();
  const dashboardPath = getDashboardPathForRole(user?.role);

  return (
    <section className="space-y-6 text-left">
      <div className="border-b border-border pb-4">
        <h1 className="text-2xl font-medium text-ink">{title}</h1>
        <p className="mt-1 text-sm text-muted">{description}</p>
      </div>

      <EmptyState
        title={`${title} workspace ready`}
        description="API endpoints for this module are active on the backend. Dedicated interactive UI screens will be mounted here in the next phase."
        action={
          <Link
            to={dashboardPath}
            className="inline-flex items-center gap-2 rounded border border-border bg-surface px-3.5 py-2 text-sm font-medium text-ink hover:border-primary hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
            Return to overview
          </Link>
        }
      />
    </section>
  );
}
