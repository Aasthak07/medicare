import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, ChevronRight, Clock, FileText } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/api.js';
import { formatINR, formatShortDate } from '../../lib/formatters.js';
import { useToast } from '../../context/ToastContext.jsx';
import { RescheduleModal } from '../../components/appointments/RescheduleModal.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { EmptyState } from '../../components/ui/EmptyState.jsx';
import { InlineError } from '../../components/ui/InlineError.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { CardSkeleton, Skeleton } from '../../components/ui/Skeleton.jsx';
import { Table } from '../../components/ui/Table.jsx';

export function PatientDashboardPage() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const [selectedVisit, setSelectedVisit] = useState(null);
  const [visitPrescription, setVisitPrescription] = useState(null);
  const [loadingVisitRx, setLoadingVisitRx] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/dashboard/patient');
      setData(res.data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load patient summary.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleOpenVisit = async (visit) => {
    setSelectedVisit(visit);
    setVisitPrescription(null);
    if (!visit.prescriptionId) return;

    setLoadingVisitRx(true);
    try {
      const { data: rxData } = await api.get(
        `/prescriptions/${visit.prescriptionId}`
      );
      setVisitPrescription(rxData.prescription);
    } catch {
      setVisitPrescription(null);
    } finally {
      setLoadingVisitRx(false);
    }
  };

  const handleCancelNext = async () => {
    if (!data?.nextAppointment?.id) return;
    setCancelling(true);
    try {
      await api.patch(`/appointments/${data.nextAppointment.id}/cancel`);
      toast.success('Appointment cancelled.');
      setCancelConfirmOpen(false);
      loadDashboard();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not cancel appointment.'));
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-16 w-full" />
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }

  if (error) {
    return <InlineError message={error} onRetry={loadDashboard} />;
  }

  const metrics = data?.metrics || {};
  const nextAppt = data?.nextAppointment;
  const visits = data?.recentVisits || [];

  const statItems = [
    { label: 'Upcoming visits', value: metrics.upcomingAppointments ?? 0 },
    { label: 'Active prescriptions', value: metrics.activePrescriptions ?? 0 },
    { label: 'Lab reports ready', value: metrics.labReportsReady ?? 0 },
    {
      label: 'Medicine spend (month)',
      value: formatINR(metrics.medicineSpendThisMonth ?? 0),
    },
  ];

  const visitColumns = [
    {
      key: 'appointmentDate',
      header: 'Date',
      render: (row) => (
        <button
          type="button"
          onClick={() => handleOpenVisit(row)}
          className="text-left font-medium tabular-nums text-primary hover:underline"
        >
          {formatShortDate(row.appointmentDate)}
        </button>
      ),
    },
    {
      key: 'doctor',
      header: 'Doctor',
      render: (row) => (
        <button
          type="button"
          onClick={() => handleOpenVisit(row)}
          className="text-left"
        >
          <p className="font-medium text-ink">{row.doctor?.name}</p>
          <p className="text-xs text-muted">{row.doctor?.specialization}</p>
        </button>
      ),
    },
    {
      key: 'reason',
      header: 'Consultation reason',
      render: (row) => (
        <button
          type="button"
          onClick={() => handleOpenVisit(row)}
          className="text-left text-ink"
        >
          {row.reason}
        </button>
      ),
    },
    {
      key: 'prescriptionId',
      header: 'Record',
      render: (row) => (
        <button
          type="button"
          onClick={() => handleOpenVisit(row)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
        >
          {row.prescriptionId ? <Badge tone="moss">Rx issued</Badge> : 'Visit summary'}
          <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.5} />
        </button>
      ),
    },
  ];

  return (
    <section className="space-y-6 text-left">
      <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-medium text-ink">Patient care summary</h1>
          <p className="mt-1 text-sm text-muted">
            Manage upcoming consultations, prescriptions, pharmacy orders, and lab
            reports.
          </p>
        </div>
        <Link
          to="/patient/doctors"
          className="inline-flex items-center justify-center rounded border border-primary bg-primary px-4 py-2 text-sm font-medium text-surface hover:bg-primary/90"
        >
          Book appointment
        </Link>
      </div>

      {/* Compact horizontal stat strip */}
      <div className="grid grid-cols-2 divide-y divide-border rounded border border-border bg-surface sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        {statItems.map((item) => (
          <div key={item.label} className="px-4 py-3.5">
            <p className="text-[11px] font-medium uppercase tracking-wide text-muted">
              {item.label}
            </p>
            <p className="mt-1 font-display text-xl font-medium tabular-nums text-ink">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {/* Large Next Appointment panel */}
      <div className="rounded border border-border bg-surface p-6">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium uppercase tracking-wide text-muted">
            Next appointment
          </span>
          {nextAppt ? <Badge status={nextAppt.status} /> : null}
        </div>

        {nextAppt ? (
          <div className="mt-4 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2">
              <h2 className="text-2xl font-medium text-ink">
                {nextAppt.doctor?.name}
              </h2>
              <p className="text-sm text-muted">
                {nextAppt.doctor?.specialization} · Consultation fee{' '}
                <span className="font-medium tabular-nums text-ink">
                  {formatINR(nextAppt.doctor?.consultationFee)}
                </span>
              </p>
              <p className="text-sm text-ink">{nextAppt.reason}</p>
              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-muted">
                <span className="inline-flex items-center gap-1.5 font-mono text-ink">
                  <Calendar className="h-3.5 w-3.5 text-primary" strokeWidth={1.5} />
                  {formatShortDate(nextAppt.appointmentDate)}
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono text-ink">
                  <Clock className="h-3.5 w-3.5 text-primary" strokeWidth={1.5} />
                  {nextAppt.slotTime}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                variant="secondary"
                onClick={() => setRescheduleOpen(true)}
              >
                Reschedule
              </Button>
              <Button
                variant="danger"
                onClick={() => setCancelConfirmOpen(true)}
              >
                Cancel appointment
              </Button>
            </div>
          </div>
        ) : (
          <div className="mt-4">
            <EmptyState
              title="No upcoming consultation scheduled"
              description="Browse available specialists and pick an open time slot."
              action={
                <Link
                  to="/patient/doctors"
                  className="inline-flex items-center rounded border border-primary bg-primary px-3.5 py-2 text-sm font-medium text-surface"
                >
                  Find a doctor
                </Link>
              }
            />
          </div>
        )}
      </div>

      {/* Recent visits table */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-medium text-ink">Recent visits</h2>
          <Link
            to="/patient/appointments"
            className="text-xs font-medium text-primary hover:underline"
          >
            View all appointments
          </Link>
        </div>
        <Table
          columns={visitColumns}
          data={visits}
          emptyTitle="No completed visits yet"
          emptyDescription="Completed consultations and issued prescriptions will appear here."
        />
      </div>

      <RescheduleModal
        appointment={nextAppt}
        open={rescheduleOpen}
        onClose={() => setRescheduleOpen(false)}
        onRescheduled={loadDashboard}
      />

      <Modal
        open={cancelConfirmOpen}
        onClose={() => setCancelConfirmOpen(false)}
        title="Cancel upcoming appointment"
        subtitle={
          nextAppt
            ? `${nextAppt.doctor?.name} · ${formatShortDate(
                nextAppt.appointmentDate
              )} at ${nextAppt.slotTime}`
            : ''
        }
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setCancelConfirmOpen(false)}
              disabled={cancelling}
            >
              Keep appointment
            </Button>
            <Button
              variant="danger"
              onClick={handleCancelNext}
              loading={cancelling}
            >
              Confirm cancellation
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">
          Cancelling frees this time slot immediately for other patients. You can
          always book a new consultation later.
        </p>
      </Modal>

      <Modal
        open={Boolean(selectedVisit)}
        onClose={() => setSelectedVisit(null)}
        title="Visit summary"
        subtitle={
          selectedVisit
            ? `${formatShortDate(selectedVisit.appointmentDate)} · ${
                selectedVisit.slotTime
              }`
            : ''
        }
        maxWidthClass="max-w-xl"
        footer={
          selectedVisit?.prescriptionId ? (
            <Link
              to={`/patient/prescriptions/${selectedVisit.prescriptionId}`}
              className="inline-flex items-center gap-1.5 rounded border border-primary bg-primary px-4 py-2 text-sm font-medium text-surface"
            >
              <FileText className="h-4 w-4" strokeWidth={1.5} />
              Open full prescription
            </Link>
          ) : null
        }
      >
        {selectedVisit ? (
          <div className="space-y-4 text-sm">
            <div className="grid gap-3 rounded border border-border bg-bg/50 p-3.5 sm:grid-cols-2">
              <div>
                <p className="text-xs text-muted">Doctor</p>
                <p className="font-medium text-ink">
                  {selectedVisit.doctor?.name}
                </p>
                <p className="text-xs text-muted">
                  {selectedVisit.doctor?.specialization}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted">Consultation reason</p>
                <p className="text-ink">{selectedVisit.reason}</p>
              </div>
            </div>

            {selectedVisit.prescriptionId ? (
              <div className="space-y-2">
                <p className="text-xs font-medium uppercase tracking-wide text-muted">
                  Prescription items
                </p>
                {loadingVisitRx ? (
                  <Skeleton className="h-20 w-full" />
                ) : visitPrescription ? (
                  <div className="divide-y divide-border rounded border border-border">
                    {visitPrescription.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between px-3 py-2 text-xs"
                      >
                        <div>
                          <p className="font-medium text-ink">
                            {item.medicineName}
                          </p>
                          <p className="text-muted">
                            {item.dose} · {item.frequency} · {item.duration}
                          </p>
                        </div>
                        <span className="font-mono text-ink">
                          Qty {item.quantity}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted">
                    Prescription details could not be loaded.
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs text-muted">
                No prescription was issued during this visit.
              </p>
            )}
          </div>
        ) : null}
      </Modal>
    </section>
  );
}
