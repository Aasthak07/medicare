import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, FileText, FlaskConical, Search, UserX } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/api.js';
import { formatShortDate } from '../../lib/formatters.js';
import { useToast } from '../../context/ToastContext.jsx';
import { OrderLabTestModal } from '../../components/doctor/OrderLabTestModal.jsx';
import { PrescriptionEditorModal } from '../../components/doctor/PrescriptionEditorModal.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { InlineError } from '../../components/ui/InlineError.jsx';
import { Pagination } from '../../components/ui/Pagination.jsx';
import { Table } from '../../components/ui/Table.jsx';

const TABS = [
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'past', label: 'Past' },
  { key: 'all', label: 'All' },
];

export function DoctorAppointmentsPage() {
  const toast = useToast();
  const [timeframe, setTimeframe] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [appointments, setAppointments] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 10 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState('');

  const [rxTargetAppt, setRxTargetAppt] = useState(null);
  const [existingRx, setExistingRx] = useState(null);
  const [labTargetAppt, setLabTargetAppt] = useState(null);

  const fetchAppointments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { timeframe, page, limit: 10 };
      if (search) params.search = search;
      const { data } = await api.get('/appointments', { params });
      setAppointments(data.data || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0, limit: 10 });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load appointments.'));
    } finally {
      setLoading(false);
    }
  }, [timeframe, page, search]);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  const handleUpdateStatus = async (apptId, status) => {
    setUpdatingId(apptId);
    try {
      await api.patch(`/appointments/${apptId}/status`, { status });
      toast.success(`Appointment marked ${status.toLowerCase().replace('_', '-')}.`);
      fetchAppointments();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not update status.'));
    } finally {
      setUpdatingId('');
    }
  };

  const handleOpenPrescription = async (appt) => {
    if (appt.prescriptionId) {
      try {
        const { data } = await api.get(`/prescriptions/${appt.prescriptionId}`);
        setExistingRx(data.prescription);
        setRxTargetAppt(appt);
      } catch (err) {
        toast.error(getApiErrorMessage(err, 'Could not load prescription.'));
      }
    } else {
      setExistingRx(null);
      setRxTargetAppt(appt);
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
          <p className="text-xs text-muted">{row.patient?.phone || '—'}</p>
        </div>
      ),
    },
    { key: 'reason', header: 'Reason' },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <Badge status={row.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="flex justify-end gap-1.5">
          {row.status === 'CONFIRMED' ? (
            <>
              <Button
                size="sm"
                loading={updatingId === row.id}
                onClick={() => handleUpdateStatus(row.id, 'COMPLETED')}
              >
                <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                Complete
              </Button>
              <Button
                size="sm"
                variant="secondary"
                loading={updatingId === row.id}
                onClick={() => handleUpdateStatus(row.id, 'NO_SHOW')}
              >
                <UserX className="h-3.5 w-3.5" strokeWidth={1.5} />
                No-show
              </Button>
            </>
          ) : null}
          {row.status === 'COMPLETED' ? (
            <>
              <Button
                size="sm"
                variant={row.prescriptionId ? 'secondary' : 'primary'}
                onClick={() => handleOpenPrescription(row)}
              >
                <FileText className="h-3.5 w-3.5" strokeWidth={1.5} />
                {row.prescriptionId ? 'Edit Rx' : 'Write Rx'}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setLabTargetAppt(row)}
              >
                <FlaskConical className="h-3.5 w-3.5" strokeWidth={1.5} />
                Lab
              </Button>
            </>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <section className="space-y-5 text-left">
      <div className="border-b border-border pb-4">
        <h1 className="text-2xl font-medium text-ink">Appointments</h1>
        <p className="mt-1 text-sm text-muted">
          Review scheduled and completed consultations across your practice.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded border border-border bg-surface p-0.5">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setTimeframe(tab.key);
                setPage(1);
              }}
              className={`rounded px-4 py-1.5 text-sm font-medium transition-colors ${
                timeframe === tab.key
                  ? 'bg-primary text-surface'
                  : 'text-muted hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSearch(searchInput.trim());
            setPage(1);
          }}
          className="flex items-center gap-2"
        >
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted"
              strokeWidth={1.5}
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search patient or reason"
              className="w-full rounded border border-border bg-surface py-1.5 pl-9 pr-3 text-sm text-ink placeholder:text-muted/70 focus:border-primary focus:outline-none"
            />
          </div>
          <Button type="submit" variant="secondary" size="sm">
            Search
          </Button>
        </form>
      </div>

      <InlineError message={error} onRetry={fetchAppointments} />

      <Table
        columns={columns}
        data={appointments}
        loading={loading}
        emptyTitle="No consultations found"
        emptyDescription="Adjust your tab or search filter to view consultations."
      />

      <Pagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        total={pagination.total}
        limit={pagination.limit}
        onPageChange={setPage}
      />

      <PrescriptionEditorModal
        open={Boolean(rxTargetAppt)}
        onClose={() => {
          setRxTargetAppt(null);
          setExistingRx(null);
        }}
        appointment={rxTargetAppt}
        existingPrescription={existingRx}
        onSaved={fetchAppointments}
      />

      <OrderLabTestModal
        open={Boolean(labTargetAppt)}
        onClose={() => setLabTargetAppt(null)}
        patientId={labTargetAppt?.patientId}
        prescriptionId={labTargetAppt?.prescriptionId || null}
        patientName={labTargetAppt?.patient?.name}
      />
    </section>
  );
}
