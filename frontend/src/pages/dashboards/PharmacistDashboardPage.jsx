import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Clock, Package } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/api.js';
import { formatINR, formatShortDate } from '../../lib/formatters.js';
import { Badge } from '../../components/ui/Badge.jsx';
import { InlineError } from '../../components/ui/InlineError.jsx';
import { CardSkeleton } from '../../components/ui/Skeleton.jsx';
import { Table } from '../../components/ui/Table.jsx';

export function PharmacistDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/dashboard/pharmacist');
      setData(res.data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load pharmacy overview.'));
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
  const lowStock = data?.lowStockMedicines || [];
  const expiring = data?.expiringOrExpiredMedicines || [];

  const medicineColumns = [
    { key: 'name', header: 'Medicine' },
    { key: 'category', header: 'Category' },
    {
      key: 'stock',
      header: 'Stock',
      numeric: true,
      render: (row) => (
        <span className={row.lowStock ? 'font-medium text-accent' : ''}>
          {row.stock}
        </span>
      ),
    },
    {
      key: 'price',
      header: 'Price',
      numeric: true,
      render: (row) => formatINR(row.price),
    },
    {
      key: 'expiryDate',
      header: 'Expiry',
      render: (row) => formatShortDate(row.expiryDate),
    },
    {
      key: 'status',
      header: 'Alert',
      render: (row) => (
        <div className="flex flex-wrap gap-1.5">
          {row.expired ? <Badge status="EXPIRED" /> : null}
          {row.lowStock ? <Badge status="LOW_STOCK" /> : null}
        </div>
      ),
    },
  ];

  return (
    <section className="space-y-6 text-left">
      <div className="border-b border-border pb-4">
        <h1 className="text-2xl font-medium text-ink">Pharmacy inventory &amp; queue</h1>
        <p className="mt-1 text-sm text-muted">
          Pending medicine dispatches, low-stock thresholds, and expiry alerts.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <article className="rounded border border-border bg-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wide text-muted">
              Low stock (&lt; 10)
            </span>
            <AlertTriangle className="h-4 w-4 text-accent" strokeWidth={1.5} />
          </div>
          <p className="mt-3 font-display text-2xl font-medium tabular-nums text-ink">
            {metrics.lowStockCount ?? 0}
          </p>
        </article>

        <article className="rounded border border-border bg-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wide text-muted">
              Pending orders
            </span>
            <Package className="h-4 w-4 text-primary" strokeWidth={1.5} />
          </div>
          <p className="mt-3 font-display text-2xl font-medium tabular-nums text-ink">
            {metrics.pendingOrdersCount ?? 0}
          </p>
        </article>

        <article className="rounded border border-border bg-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wide text-muted">
              Expired / expiring (30d)
            </span>
            <Clock className="h-4 w-4 text-status-brick" strokeWidth={1.5} />
          </div>
          <p className="mt-3 font-display text-2xl font-medium tabular-nums text-ink">
            {metrics.expiringOrExpiredCount ?? 0}
          </p>
        </article>
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-medium text-ink">Low-stock medicines</h2>
        <Table
          columns={medicineColumns}
          data={lowStock}
          emptyTitle="Stock levels are healthy"
          emptyDescription="No active medicines currently have fewer than 10 units in stock."
        />
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-medium text-ink">Expired or expiring within 30 days</h2>
        <Table
          columns={medicineColumns}
          data={expiring}
          emptyTitle="No upcoming expiries"
          emptyDescription="All active stock expires more than 30 days from today."
        />
      </div>
    </section>
  );
}
