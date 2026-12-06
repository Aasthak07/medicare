import { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Calendar, IndianRupee, Search, Stethoscope, Users } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/api.js';
import { formatINR, formatShortDate } from '../../lib/formatters.js';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { InlineError } from '../../components/ui/InlineError.jsx';
import { CardSkeleton } from '../../components/ui/Skeleton.jsx';
import { Table } from '../../components/ui/Table.jsx';

const DONUT_COLORS = [
  '#1F5C53',
  '#35586A',
  '#8C6520',
  '#C4532D',
  '#366347',
  '#5E6B6C',
  '#9C3D32',
];

export function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [globalQuery, setGlobalQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [searching, setSearching] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/dashboard/admin');
      setData(res.data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load operations dashboard.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleGlobalSearch = async (e) => {
    e.preventDefault();
    const term = globalQuery.trim();
    if (!term) {
      setSearchResults(null);
      return;
    }
    setSearching(true);
    try {
      const { data: res } = await api.get('/admin/search', { params: { q: term } });
      setSearchResults(res);
    } catch {
      setSearchResults(null);
    } finally {
      setSearching(false);
    }
  };

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <CardSkeleton />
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
  const last7Days = (data?.appointmentsLast7Days || []).map((d) => ({
    ...d,
    label: formatShortDate(d.date),
  }));
  const departments = data?.patientsByDepartment || [];
  const latestAppointments = data?.latestAppointments || [];
  const lowStockMedicines = data?.lowStockMedicines || [];
  const recentRegistrations = data?.recentRegistrations || [];

  const cards = [
    { label: 'Active patients', value: metrics.totalPatients ?? 0, icon: Users },
    { label: 'Active doctors', value: metrics.totalDoctors ?? 0, icon: Stethoscope },
    {
      label: 'Today’s appointments',
      value: metrics.todaysAppointments ?? 0,
      subtext: `${metrics.totalAppointments ?? 0} total bookings`,
      icon: Calendar,
    },
    {
      label: 'Total revenue',
      value: formatINR(metrics.revenue ?? 0),
      subtext: `Consult ${formatINR(metrics.consultationRevenue ?? 0)} · Rx ${formatINR(
        metrics.pharmacyRevenue ?? 0
      )}`,
      icon: IndianRupee,
    },
  ];

  const appointmentColumns = [
    {
      key: 'appointmentDate',
      header: 'Date & slot',
      render: (row) => (
        <span className="font-mono text-xs tabular-nums">
          {formatShortDate(row.appointmentDate)} · {row.slotTime}
        </span>
      ),
    },
    { key: 'patientName', header: 'Patient' },
    {
      key: 'doctorName',
      header: 'Doctor',
      render: (row) => (
        <div>
          <p className="font-medium text-ink">{row.doctorName}</p>
          <p className="text-xs text-muted">{row.specialization}</p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <Badge status={row.status} />,
    },
  ];

  const lowStockColumns = [
    {
      key: 'name',
      header: 'Medicine',
      render: (row) => (
        <div>
          <p className="font-medium text-ink">{row.name}</p>
          <p className="text-xs text-muted">{row.category}</p>
        </div>
      ),
    },
    {
      key: 'stock',
      header: 'Stock',
      numeric: true,
      render: (row) => (
        <span className="font-mono font-medium text-accent">{row.stock}</span>
      ),
    },
    {
      key: 'status',
      header: 'Alert',
      render: (row) => (
        <div className="flex flex-wrap gap-1">
          {row.lowStock ? <Badge status="LOW_STOCK" /> : null}
          {row.expired ? <Badge status="EXPIRED" /> : null}
        </div>
      ),
    },
  ];

  const registrationColumns = [
    {
      key: 'name',
      header: 'User',
      render: (row) => (
        <div>
          <p className="font-medium text-ink">{row.name}</p>
          <p className="font-mono text-xs text-muted">{row.email}</p>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      render: (row) => <Badge tone="slate">{row.role}</Badge>,
    },
    {
      key: 'isActive',
      header: 'Status',
      render: (row) => <Badge status={row.isActive ? 'ACTIVE' : 'INACTIVE'} />,
    },
    {
      key: 'createdAt',
      header: 'Joined',
      render: (row) => (
        <span className="font-mono text-xs">{formatShortDate(row.createdAt)}</span>
      ),
    },
  ];

  return (
    <section className="space-y-6 text-left">
      <div className="flex flex-col gap-3 border-b border-border pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-medium text-ink">
            Hospital &amp; pharmacy operations
          </h1>
          <p className="mt-1 text-sm text-muted">
            Live counts, 7-day booking volume, department share, low-stock alerts, and
            registrations.
          </p>
        </div>

        <form onSubmit={handleGlobalSearch} className="flex items-center gap-2">
          <div className="relative w-full sm:w-72">
            <Search
              className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted"
              strokeWidth={1.5}
            />
            <input
              type="search"
              value={globalQuery}
              onChange={(e) => {
                setGlobalQuery(e.target.value);
                if (!e.target.value.trim()) setSearchResults(null);
              }}
              placeholder="Search appointments, Rx, orders"
              className="w-full rounded border border-border bg-surface py-1.5 pl-9 pr-3 text-sm text-ink placeholder:text-muted/70 focus:border-primary focus:outline-none"
            />
          </div>
          <Button type="submit" variant="secondary" size="sm" loading={searching}>
            Search
          </Button>
        </form>
      </div>

      {/* Global search panel */}
      {searchResults ? (
        <div className="space-y-3 rounded border border-primary/30 bg-surface p-5">
          <div className="flex items-center justify-between border-b border-border pb-2">
            <p className="text-sm font-medium text-ink">
              Global search results for “{searchResults.query}”
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchResults(null);
                setGlobalQuery('');
              }}
              className="text-xs text-muted hover:text-ink"
            >
              Clear
            </button>
          </div>
          <div className="grid gap-4 text-xs md:grid-cols-3">
            <div>
              <p className="font-medium uppercase tracking-wide text-muted">
                Appointments ({searchResults.appointments?.length || 0})
              </p>
              <div className="mt-2 space-y-1.5">
                {(searchResults.appointments || []).slice(0, 5).map((a) => (
                  <div key={a.id} className="rounded border border-border p-2">
                    <p className="font-medium text-ink">
                      {a.patientName} → {a.doctorName}
                    </p>
                    <p className="text-muted">
                      {formatShortDate(a.appointmentDate)} {a.slotTime} · {a.status}
                    </p>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <p className="font-medium uppercase tracking-wide text-muted">
                Prescriptions ({searchResults.prescriptions?.length || 0})
              </p>
              <div className="mt-2 space-y-1.5">
                {(searchResults.prescriptions || []).slice(0, 5).map((rx) => (
                  <div key={rx.id} className="rounded border border-border p-2">
                    <p className="font-mono font-medium text-primary">
                      {rx.prescriptionCode}
                    </p>
                    <p className="text-ink">
                      {rx.patientName} · {rx.doctorName}
                    </p>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <p className="font-medium uppercase tracking-wide text-muted">
                Orders ({searchResults.orders?.length || 0})
              </p>
              <div className="mt-2 space-y-1.5">
                {(searchResults.orders || []).slice(0, 5).map((o) => (
                  <div key={o.id} className="rounded border border-border p-2">
                    <p className="font-mono font-medium text-ink">
                      {o.orderCode} · {formatINR(o.totalAmount)}
                    </p>
                    <p className="text-muted">
                      {o.patientName} · {o.status}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Metric cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ label, value, subtext, icon: Icon }) => (
          <article key={label} className="rounded border border-border bg-surface p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wide text-muted">
                {label}
              </span>
              <Icon className="h-4 w-4 text-primary" strokeWidth={1.5} />
            </div>
            <p className="mt-3 font-display text-2xl font-medium tabular-nums text-ink">
              {value}
            </p>
            {subtext ? (
              <p className="mt-1 text-[11px] tabular-nums text-muted">{subtext}</p>
            ) : null}
          </article>
        ))}
      </div>

      {/* Charts: 7-day bar chart & Department donut */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded border border-border bg-surface p-5 lg:col-span-7">
          <h2 className="text-base font-medium text-ink">Appointments (last 7 days)</h2>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={last7Days}>
                <CartesianGrid stroke="#E1DCD2" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#5E6B6C', fontSize: 11 }}
                  axisLine={{ stroke: '#E1DCD2' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#5E6B6C', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E1DCD2',
                    borderRadius: '6px',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="count"
                  name="Appointments"
                  fill="#1F5C53"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded border border-border bg-surface p-5 lg:col-span-5">
          <h2 className="text-base font-medium text-ink">Patients by department</h2>
          {departments.length === 0 ? (
            <p className="mt-8 text-center text-xs text-muted">
              No department consultation data yet.
            </p>
          ) : (
            <div className="mt-3 flex flex-col items-center gap-3 sm:flex-row lg:flex-col xl:flex-row">
              <div className="h-56 w-56 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={departments}
                      dataKey="count"
                      nameKey="specialization"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={82}
                      paddingAngle={2}
                    >
                      {departments.map((entry, idx) => (
                        <Cell
                          key={entry.specialization}
                          fill={DONUT_COLORS[idx % DONUT_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#E1DCD2',
                        borderRadius: '6px',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="w-full space-y-1.5 text-xs">
                {departments.map((dept, idx) => (
                  <li
                    key={dept.specialization}
                    className="flex items-center justify-between gap-2"
                  >
                    <span className="flex items-center gap-2 truncate text-ink">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-sm"
                        style={{
                          backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length],
                        }}
                      />
                      <span className="truncate">{dept.specialization}</span>
                    </span>
                    <span className="font-mono tabular-nums text-muted">
                      {dept.count}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Latest appointments */}
      <div className="space-y-3">
        <h2 className="text-lg font-medium text-ink">Latest appointments</h2>
        <Table
          columns={appointmentColumns}
          data={latestAppointments}
          emptyTitle="No appointments recorded"
          emptyDescription="Recent appointments will appear here once booked."
        />
      </div>

      {/* Low-stock & Recent registrations */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3">
          <h2 className="text-lg font-medium text-ink">Low-stock medicines</h2>
          <Table
            columns={lowStockColumns}
            data={lowStockMedicines}
            emptyTitle="All stock levels healthy"
            emptyDescription="No active medicines currently have fewer than 10 units."
          />
        </div>

        <div className="space-y-3">
          <h2 className="text-lg font-medium text-ink">Recent registrations</h2>
          <Table
            columns={registrationColumns}
            data={recentRegistrations}
            emptyTitle="No recent user registrations"
            emptyDescription="Newly registered users will appear here."
          />
        </div>
      </div>
    </section>
  );
}
