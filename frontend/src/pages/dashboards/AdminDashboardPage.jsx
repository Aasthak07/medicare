import { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Calendar, IndianRupee, Stethoscope, Users } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/api.js';
import { formatINR, formatShortDate } from '../../lib/formatters.js';
import { Badge } from '../../components/ui/Badge.jsx';
import { InlineError } from '../../components/ui/InlineError.jsx';
import { CardSkeleton } from '../../components/ui/Skeleton.jsx';
import { Table } from '../../components/ui/Table.jsx';

export function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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

  const cards = [
    { label: 'Active patients', value: metrics.totalPatients ?? 0, icon: Users },
    { label: 'Active doctors', value: metrics.totalDoctors ?? 0, icon: Stethoscope },
    {
      label: 'Today’s appointments',
      value: metrics.todaysAppointments ?? 0,
      icon: Calendar,
    },
    {
      label: 'Total revenue',
      value: formatINR(metrics.revenue ?? 0),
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

  return (
    <section className="space-y-6 text-left">
      <div className="border-b border-border pb-4">
        <h1 className="text-2xl font-medium text-ink">Hospital &amp; pharmacy operations</h1>
        <p className="mt-1 text-sm text-muted">
          Live counts, 7-day booking volume, and department load across the facility.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ label, value, icon: Icon }) => (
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
          </article>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded border border-border bg-surface p-5 lg:col-span-7">
          <h2 className="text-base font-medium text-ink">Appointments (last 7 days)</h2>
          <div className="mt-4 h-60 w-full">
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
                <Bar dataKey="count" name="Appointments" fill="#1F5C53" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded border border-border bg-surface p-5 lg:col-span-5">
          <h2 className="text-base font-medium text-ink">Patients by department</h2>
          <div className="mt-4 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={departments} layout="vertical" margin={{ left: 16 }}>
                <CartesianGrid stroke="#E1DCD2" horizontal={false} />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fill: '#5E6B6C', fontSize: 11 }}
                  axisLine={{ stroke: '#E1DCD2' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="specialization"
                  width={110}
                  tick={{ fill: '#1C2B2D', fontSize: 11 }}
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
                <Bar dataKey="count" name="Patients" fill="#35586A" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-medium text-ink">Latest appointments</h2>
        <Table
          columns={appointmentColumns}
          data={latestAppointments}
          emptyTitle="No appointments recorded"
          emptyDescription="Recent appointments will appear here once booked."
        />
      </div>
    </section>
  );
}
