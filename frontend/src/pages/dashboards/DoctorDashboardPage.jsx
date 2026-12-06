import { useCallback, useEffect, useState } from 'react';
import { CalendarCheck, Clock, Users } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/api.js';
import { formatShortDate } from '../../lib/formatters.js';
import { Badge } from '../../components/ui/Badge.jsx';
import { EmptyState } from '../../components/ui/EmptyState.jsx';
import { InlineError } from '../../components/ui/InlineError.jsx';
import { CardSkeleton } from '../../components/ui/Skeleton.jsx';
import { Table } from '../../components/ui/Table.jsx';

export function DoctorDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/dashboard/doctor');
      setData(res.data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load doctor queue summary.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-3">
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }

  if (error) {
    return <InlineError message={error} onRetry={loadDashboard} />;
  }

  const metrics = data?.metrics || {};
  const nextPatient = data?.nextPatient;
  const queuePreview = data?.queuePreview || [];

  const columns = [
    {
      key: 'slotTime',
      header: 'Slot',
      render: (row) => <span className="font-mono text-xs">{row.slotTime}</span>,
    },
    { key: 'patientName', header: 'Patient' },
    { key: 'reason', header: 'Reason' },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <Badge status={row.status} />,
    },
  ];

  return (
    <section className="space-y-6 text-left">
      <div className="border-b border-border pb-4">
        <h1 className="text-2xl font-medium text-ink">
          Consultation schedule · {formatShortDate(data?.date)}
        </h1>
        <p className="mt-1 text-sm text-muted">
          Today’s patient queue ordered by appointment slot.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <article className="rounded border border-border bg-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wide text-muted">
              Scheduled today
            </span>
            <Users className="h-4 w-4 text-primary" strokeWidth={1.5} />
          </div>
          <p className="mt-3 font-display text-2xl font-medium tabular-nums text-ink">
            {metrics.todaysCount ?? 0}
          </p>
        </article>

        <article className="rounded border border-border bg-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wide text-muted">
              Waiting / pending
            </span>
            <Clock className="h-4 w-4 text-status-ochre" strokeWidth={1.5} />
          </div>
          <p className="mt-3 font-display text-2xl font-medium tabular-nums text-ink">
            {metrics.pending ?? 0}
          </p>
        </article>

        <article className="rounded border border-border bg-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wide text-muted">
              Completed
            </span>
            <CalendarCheck className="h-4 w-4 text-status-moss" strokeWidth={1.5} />
          </div>
          <p className="mt-3 font-display text-2xl font-medium tabular-nums text-ink">
            {metrics.completed ?? 0}
          </p>
        </article>
      </div>

      <div className="rounded border border-border bg-surface p-5">
        <h2 className="text-lg font-medium text-ink">Next patient in queue</h2>
        {nextPatient ? (
          <div className="mt-3 flex flex-col gap-3 border-t border-border pt-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-medium text-ink">{nextPatient.patient?.name}</p>
              <p className="mt-0.5 text-sm text-muted">{nextPatient.reason}</p>
              {nextPatient.patient?.allergies ? (
                <p className="mt-1 text-xs text-accent">
                  Allergies: {nextPatient.patient.allergies}
                </p>
              ) : null}
            </div>
            <span className="font-mono text-sm font-medium text-primary">
              {nextPatient.slotTime}
            </span>
          </div>
        ) : (
          <div className="mt-3">
            <EmptyState
              title="No pending patients today"
              description="All scheduled appointments for today are complete or cleared."
            />
          </div>
        )}
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-medium text-ink">Today’s queue</h2>
        <Table
          columns={columns}
          data={queuePreview}
          emptyTitle="No appointments scheduled today"
          emptyDescription="Booked consultations for today will appear here in slot order."
        />
      </div>
    </section>
  );
}
