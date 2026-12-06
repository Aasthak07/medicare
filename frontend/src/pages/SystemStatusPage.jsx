import { useCallback, useEffect, useState } from 'react';
import { Database, RefreshCw, Server } from 'lucide-react';
import { api, getApiErrorMessage } from '../lib/api.js';
import { formatClockTime, formatShortDate } from '../lib/formatters.js';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { InlineError } from '../components/ui/InlineError.jsx';
import { CardSkeleton } from '../components/ui/Skeleton.jsx';
import { StatusBadge } from '../components/ui/StatusBadge.jsx';

export function SystemStatusPage() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchHealth = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/health');
      setHealth(response.data);
    } catch (err) {
      setHealth(null);
      setError(getApiErrorMessage(err, 'Could not reach MediCare API.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHealth();
  }, [fetchHealth]);

  return (
    <section className="space-y-6 text-left">
      <div className="flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-medium tracking-tight text-ink sm:text-3xl">
            Operations health
          </h1>
          <p className="mt-1 text-sm text-muted">
            Live API process and PostgreSQL readiness for this workspace.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchHealth}
          disabled={loading}
          className="inline-flex items-center gap-2 self-start rounded border border-border bg-surface px-3.5 py-2 text-sm font-medium text-ink transition-colors hover:border-primary hover:text-primary disabled:opacity-60 sm:self-auto"
        >
          <RefreshCw
            className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
            strokeWidth={1.5}
          />
          Check status
        </button>
      </div>

      <InlineError message={error} onRetry={fetchHealth} />

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : health ? (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <article className="rounded border border-border bg-surface p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wide text-muted">
                  API server
                </span>
                <Server className="h-4 w-4 text-primary" strokeWidth={1.5} />
              </div>
              <p className="mt-3 font-display text-2xl font-medium capitalize text-ink">
                {health.status}
              </p>
              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="font-mono text-xs text-muted">
                  {health.service}
                </span>
                <StatusBadge tone="moss">Online</StatusBadge>
              </div>
            </article>

            <article className="rounded border border-border bg-surface p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wide text-muted">
                  PostgreSQL
                </span>
                <Database className="h-4 w-4 text-primary" strokeWidth={1.5} />
              </div>
              <p className="mt-3 font-display text-2xl font-medium capitalize text-ink">
                {health.database}
              </p>
              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="font-mono text-xs text-muted">
                  SELECT 1 verified
                </span>
                <StatusBadge tone="moss">Ready</StatusBadge>
              </div>
            </article>

            <article className="rounded border border-border bg-surface p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wide text-muted">
                  Process uptime
                </span>
              </div>
              <p className="mt-3 font-display text-2xl font-medium tabular-nums text-ink">
                {health.uptimeSeconds}s
              </p>
              <p className="mt-3 text-xs text-muted">
                Checked {formatShortDate(health.timestamp)} at{' '}
                <span className="font-mono">
                  {formatClockTime(health.timestamp)}
                </span>
              </p>
            </article>
          </div>

          <div className="rounded border border-border bg-surface p-5">
            <h2 className="text-base font-medium text-ink">
              Endpoint verification
            </h2>
            <p className="mt-1 text-sm text-muted">
              Data above is read directly from{' '}
              <code className="rounded border border-border bg-bg px-1.5 py-0.5 font-mono text-xs text-ink">
                GET /api/health
              </code>
              . Domain modules for patients, consultations, pharmacy inventory,
              and billing mount onto this pipeline in subsequent phases.
            </p>
          </div>
        </>
      ) : !error ? (
        <EmptyState
          title="No health report returned"
          description="The server responded without diagnostic fields. Try checking status again."
          action={
            <button
              type="button"
              onClick={fetchHealth}
              className="rounded border border-primary bg-primary px-3.5 py-2 text-sm font-medium text-surface"
            >
              Run health check
            </button>
          }
        />
      ) : null}
    </section>
  );
}
