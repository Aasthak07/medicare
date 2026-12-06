import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { getDashboardPathForRole, useAuth } from '../context/AuthContext.jsx';

export function NotFoundPage() {
  const { user } = useAuth();
  const target = user ? getDashboardPathForRole(user.role) : '/login';

  return (
    <div className="flex min-h-screen items-center justify-center bg-bg px-4 py-12 text-left sm:px-6">
      <div className="w-full max-w-md rounded border border-border bg-surface p-6 sm:p-8">
        <p className="font-mono text-xs uppercase tracking-wider text-muted">
          Error 404
        </p>
        <h1 className="mt-2 text-2xl font-medium text-ink">Page not found</h1>
        <p className="mt-2 text-sm text-muted">
          The route you requested does not exist or has moved. Return to your
          workspace to continue.
        </p>
        <Link
          to={target}
          className="mt-5 inline-flex items-center gap-2 rounded border border-primary bg-primary px-4 py-2 text-sm font-medium text-surface transition-colors hover:bg-primary/90"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
          {user ? 'Back to workspace' : 'Go to sign in'}
        </Link>
      </div>
    </div>
  );
}
