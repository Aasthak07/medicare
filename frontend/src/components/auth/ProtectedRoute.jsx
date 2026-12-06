import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { getDashboardPathForRole, useAuth } from '../../context/AuthContext.jsx';
import { CardSkeleton } from '../ui/Skeleton.jsx';

export function ProtectedRoute({ allowedRoles = null, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (Array.isArray(allowedRoles) && !allowedRoles.includes(user.role)) {
    const fallbackPath = getDashboardPathForRole(user.role);
    return (
      <div className="mx-auto max-w-lg rounded border border-border bg-surface p-6 text-left">
        <div className="flex h-9 w-9 items-center justify-center rounded border border-status-brick/30 bg-status-brick-bg text-status-brick">
          <ShieldAlert className="h-4 w-4" strokeWidth={1.5} />
        </div>
        <h1 className="mt-4 text-xl font-medium text-ink">Access restricted</h1>
        <p className="mt-1.5 text-sm text-muted">
          Your current role (<span className="font-mono text-xs">{user.role}</span>)
          does not have permission to open this workspace view.
        </p>
        <Link
          to={fallbackPath}
          className="mt-4 inline-flex items-center rounded border border-primary bg-primary px-4 py-2 text-sm font-medium text-surface transition-colors hover:opacity-95"
        >
          Go to your workspace
        </Link>
      </div>
    );
  }

  return children;
}
