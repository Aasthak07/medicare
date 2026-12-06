import { useCallback, useEffect, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/api.js';
import { downloadAuthenticatedFile } from '../../lib/download.js';
import { formatINR, formatShortDate } from '../../lib/formatters.js';
import { useToast } from '../../context/ToastContext.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { InlineError } from '../../components/ui/InlineError.jsx';
import { Pagination } from '../../components/ui/Pagination.jsx';
import { Select } from '../../components/ui/Select.jsx';
import { Table } from '../../components/ui/Table.jsx';

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
  { value: 'NO_SHOW', label: 'No show' },
];

export function AdminAppointmentsPage() {
  const toast = useToast();
  const [appointments, setAppointments] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 15 });
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);

  const fetchAppointments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { timeframe: 'all', page, limit: 15 };
      if (status) params.status = status;
      if (search) params.search = search;
      const { data } = await api.get('/appointments', { params });
      setAppointments(data.data || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0, limit: 15 });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load appointments.'));
    } finally {
      setLoading(false);
    }
  }, [page, status, search]);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const params = {};
      if (status) params.status = status;
      await downloadAuthenticatedFile(
        '/admin/export/appointments',
        'appointments-export.csv',
        params
      );
      toast.success('Appointments CSV exported.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not export CSV.'));
    } finally {
      setExporting(false);
    }
  };

  const columns = [
    {
      key: 'appointmentDate',
      header: 'Date & slot',
      render: (row) => (
        <span className="font-mono text-xs tabular-nums">
          {formatShortDate(row.appointmentDate)} · {row.slotTime}
        </span>
      ),
    },
    {
      key: 'patient',
      header: 'Patient',
      render: (row) => (
        <div>
          <p className="font-medium text-ink">{row.patient?.name}</p>
          <p className="font-mono text-xs text-muted">{row.patient?.phone || '—'}</p>
        </div>
      ),
    },
    {
      key: 'doctor',
      header: 'Doctor',
      render: (row) => (
        <div>
          <p className="font-medium text-ink">{row.doctor?.name}</p>
          <p className="text-xs text-muted">{row.doctor?.specialization}</p>
        </div>
      ),
    },
    { key: 'reason', header: 'Reason' },
    {
      key: 'fee',
      header: 'Fee',
      numeric: true,
      render: (row) => (
        <span className="font-mono">{formatINR(row.doctor?.consultationFee)}</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <Badge status={row.status} />,
    },
  ];

  return (
    <section className="space-y-5 text-left">
      <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-medium text-ink">All appointments</h1>
          <p className="mt-1 text-sm text-muted">
            Facility-wide appointment registry with search, status filtering, and CSV
            export.
          </p>
        </div>
        <Button variant="secondary" loading={exporting} onClick={handleExportCsv}>
          <Download className="h-4 w-4" strokeWidth={1.5} />
          Export CSV
        </Button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSearch(searchInput.trim());
            setPage(1);
          }}
          className="flex flex-1 items-center gap-2"
        >
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted"
              strokeWidth={1.5}
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search patient, doctor, department, or reason"
              className="w-full rounded border border-border bg-surface py-2 pl-9 pr-3 text-sm text-ink placeholder:text-muted/70 focus:border-primary focus:outline-none"
            />
          </div>
          <Button type="submit" variant="secondary">
            Search
          </Button>
        </form>

        <div className="w-full sm:w-48">
          <Select
            aria-label="Filter status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            options={STATUS_OPTIONS}
          />
        </div>
      </div>

      <InlineError message={error} onRetry={fetchAppointments} />

      <Table
        columns={columns}
        data={appointments}
        loading={loading}
        emptyTitle="No appointments matched"
        emptyDescription="Adjust your search query or status filter."
      />

      <Pagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        total={pagination.total}
        limit={pagination.limit}
        onPageChange={setPage}
      />
    </section>
  );
}
