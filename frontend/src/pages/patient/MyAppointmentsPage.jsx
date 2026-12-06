import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, FileText, Search } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/api.js';
import { formatINR, formatShortDate } from '../../lib/formatters.js';
import { useToast } from '../../context/ToastContext.jsx';
import { RescheduleModal } from '../../components/appointments/RescheduleModal.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { EmptyState } from '../../components/ui/EmptyState.jsx';
import { InlineError } from '../../components/ui/InlineError.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { Pagination } from '../../components/ui/Pagination.jsx';
import { CardSkeleton } from '../../components/ui/Skeleton.jsx';

const TABS = [
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'past', label: 'Past' },
];

export function MyAppointmentsPage() {
  const toast = useToast();
  const [timeframe, setTimeframe] = useState('upcoming');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [appointments, setAppointments] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 10 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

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

  const handleTabChange = (nextTab) => {
    setTimeframe(nextTab);
    setPage(1);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await api.patch(`/appointments/${cancelTarget.id}/cancel`);
      toast.success('Appointment cancelled.');
      setCancelTarget(null);
      fetchAppointments();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not cancel appointment.'));
    } finally {
      setCancelling(false);
    }
  };

  return (
    <section className="space-y-5 text-left">
      <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-medium text-ink">My appointments</h1>
          <p className="mt-1 text-sm text-muted">
            Manage upcoming consultations, reschedule slots, or view issued prescriptions.
          </p>
        </div>
        <Link
          to="/patient/doctors"
          className="inline-flex items-center justify-center rounded border border-primary bg-primary px-4 py-2 text-sm font-medium text-surface hover:bg-primary/90"
        >
          Book appointment
        </Link>
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded border border-border bg-surface p-0.5">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => handleTabChange(tab.key)}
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

        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted"
              strokeWidth={1.5}
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search doctor or reason"
              className="w-full rounded border border-border bg-surface py-1.5 pl-9 pr-3 text-sm text-ink placeholder:text-muted/70 focus:border-primary focus:outline-none"
            />
          </div>
          <Button type="submit" variant="secondary" size="sm">
            Search
          </Button>
        </form>
      </div>

      <InlineError message={error} onRetry={fetchAppointments} />

      {loading ? (
        <div className="space-y-3">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : appointments.length === 0 ? (
        <EmptyState
          title={
            timeframe === 'upcoming'
              ? 'No upcoming appointments'
              : 'No past appointments'
          }
          description={
            timeframe === 'upcoming'
              ? 'You have no confirmed upcoming consultations. Find a specialist to book.'
              : 'Completed, cancelled, and past consultations will appear here.'
          }
          action={
            timeframe === 'upcoming' ? (
              <Link
                to="/patient/doctors"
                className="inline-flex items-center rounded border border-primary bg-primary px-3.5 py-2 text-sm font-medium text-surface"
              >
                Find doctors
              </Link>
            ) : null
          }
        />
      ) : (
        <div className="space-y-3">
          {appointments.map((appt) => (
            <article
              key={appt.id}
              className="flex flex-col gap-4 rounded border border-border bg-surface p-5 lg:flex-row lg:items-center lg:justify-between"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-lg font-medium text-ink">
                    {appt.doctor?.name}
                  </h2>
                  <Badge status={appt.status} />
                </div>
                <p className="text-xs text-muted">
                  {appt.doctor?.specialization} · Fee{' '}
                  <span className="font-medium tabular-nums text-ink">
                    {formatINR(appt.doctor?.consultationFee)}
                  </span>
                </p>
                <p className="text-sm text-ink">{appt.reason}</p>
                <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-muted">
                  <span className="inline-flex items-center gap-1.5 font-mono text-ink">
                    <Calendar className="h-3.5 w-3.5 text-primary" strokeWidth={1.5} />
                    {formatShortDate(appt.appointmentDate)}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-ink">
                    <Clock className="h-3.5 w-3.5 text-primary" strokeWidth={1.5} />
                    {appt.slotTime}
                  </span>
                  <span className="font-mono text-[11px] text-muted">
                    ID {appt.id.slice(0, 8).toUpperCase()}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {appt.status === 'CONFIRMED' ? (
                  <>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setRescheduleTarget(appt)}
                    >
                      Reschedule
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => setCancelTarget(appt)}
                    >
                      Cancel
                    </Button>
                  </>
                ) : null}

                {appt.prescriptionId ? (
                  <Link
                    to={`/patient/prescriptions/${appt.prescriptionId}`}
                    className="inline-flex items-center gap-1.5 rounded border border-primary bg-primary px-3 py-1.5 text-xs font-medium text-surface hover:bg-primary/90"
                  >
                    <FileText className="h-3.5 w-3.5" strokeWidth={1.5} />
                    View prescription
                  </Link>
                ) : null}
              </div>
            </article>
          ))}

          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            total={pagination.total}
            limit={pagination.limit}
            onPageChange={setPage}
          />
        </div>
      )}

      <RescheduleModal
        appointment={rescheduleTarget}
        open={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        onRescheduled={fetchAppointments}
      />

      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Cancel appointment"
        subtitle={
          cancelTarget
            ? `${cancelTarget.doctor?.name} · ${formatShortDate(
                cancelTarget.appointmentDate
              )} at ${cancelTarget.slotTime}`
            : ''
        }
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setCancelTarget(null)}
              disabled={cancelling}
            >
              Keep appointment
            </Button>
            <Button
              variant="danger"
              onClick={handleConfirmCancel}
              loading={cancelling}
            >
              Confirm cancellation
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">
          Cancelling frees this time slot immediately for other patients.
        </p>
      </Modal>
    </section>
  );
}
