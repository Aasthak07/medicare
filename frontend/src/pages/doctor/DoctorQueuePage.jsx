import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, FileText, FlaskConical, UserX } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/api.js';
import { formatShortDate } from '../../lib/formatters.js';
import { useToast } from '../../context/ToastContext.jsx';
import { OrderLabTestModal } from '../../components/doctor/OrderLabTestModal.jsx';
import { PrescriptionEditorModal } from '../../components/doctor/PrescriptionEditorModal.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { EmptyState } from '../../components/ui/EmptyState.jsx';
import { InlineError } from '../../components/ui/InlineError.jsx';
import { CardSkeleton } from '../../components/ui/Skeleton.jsx';

export function DoctorQueuePage() {
  const toast = useToast();
  const [date, setDate] = useState('');
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState('');

  const [rxTargetAppt, setRxTargetAppt] = useState(null);
  const [existingRx, setExistingRx] = useState(null);
  const [labTargetAppt, setLabTargetAppt] = useState(null);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/doctor/queue');
      setDate(data.date || '');
      setQueue(data.queue || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load today’s queue.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const handleUpdateStatus = async (apptId, status) => {
    setUpdatingId(apptId);
    try {
      await api.patch(`/appointments/${apptId}/status`, { status });
      toast.success(
        status === 'COMPLETED'
          ? 'Appointment marked completed.'
          : 'Appointment marked no-show.'
      );
      loadQueue();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not update appointment status.'));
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
        toast.error(getApiErrorMessage(err, 'Could not load existing prescription.'));
      }
    } else {
      setExistingRx(null);
      setRxTargetAppt(appt);
    }
  };

  return (
    <section className="space-y-5 text-left">
      <div className="flex flex-col gap-2 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-medium text-ink">
            Today’s queue {date ? `· ${formatShortDate(date)}` : ''}
          </h1>
          <p className="mt-1 text-sm text-muted">
            Ordered by slot time. Mark consultations complete or no-show, issue
            prescriptions, and order lab tests.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={loadQueue}>
          Refresh queue
        </Button>
      </div>

      <InlineError message={error} onRetry={loadQueue} />

      {loading ? (
        <div className="space-y-3">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : queue.length === 0 ? (
        <EmptyState
          title="No appointments in today’s queue"
          description="Scheduled outpatient consultations for today will appear here in slot order."
        />
      ) : (
        <div className="space-y-3">
          {queue.map((appt) => (
            <article
              key={appt.id}
              className="flex flex-col gap-4 rounded border border-border bg-surface p-5 lg:flex-row lg:items-center lg:justify-between"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="rounded border border-primary/25 bg-bg px-2 py-0.5 font-mono text-xs font-medium text-primary">
                    {appt.slotTime}
                  </span>
                  <h2 className="text-lg font-medium text-ink">
                    {appt.patient?.name}
                  </h2>
                  <Badge status={appt.status} />
                </div>

                <p className="text-sm text-ink">{appt.reason}</p>

                <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
                  <span>
                    {[
                      appt.patient?.age ? `${appt.patient.age} yrs` : null,
                      appt.patient?.gender,
                      appt.patient?.bloodGroup
                        ? `Blood ${appt.patient.bloodGroup}`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(' · ') || 'Patient details'}
                  </span>
                  {appt.patient?.phone ? (
                    <span className="font-mono">{appt.patient.phone}</span>
                  ) : null}
                  {appt.patient?.allergies ? (
                    <span className="font-medium text-accent">
                      Allergies: {appt.patient.allergies}
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {appt.status === 'CONFIRMED' ? (
                  <>
                    <Button
                      size="sm"
                      loading={updatingId === appt.id}
                      onClick={() => handleUpdateStatus(appt.id, 'COMPLETED')}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                      Complete
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={updatingId === appt.id}
                      onClick={() => handleUpdateStatus(appt.id, 'NO_SHOW')}
                    >
                      <UserX className="h-3.5 w-3.5" strokeWidth={1.5} />
                      No-show
                    </Button>
                  </>
                ) : null}

                {appt.status === 'COMPLETED' ? (
                  <>
                    <Button
                      size="sm"
                      variant={appt.prescriptionId ? 'secondary' : 'primary'}
                      onClick={() => handleOpenPrescription(appt)}
                    >
                      <FileText className="h-3.5 w-3.5" strokeWidth={1.5} />
                      {appt.prescriptionId ? 'Edit prescription' : 'Write prescription'}
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setLabTargetAppt(appt)}
                    >
                      <FlaskConical className="h-3.5 w-3.5" strokeWidth={1.5} />
                      Order lab test
                    </Button>
                  </>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}

      <PrescriptionEditorModal
        open={Boolean(rxTargetAppt)}
        onClose={() => {
          setRxTargetAppt(null);
          setExistingRx(null);
        }}
        appointment={rxTargetAppt}
        existingPrescription={existingRx}
        onSaved={loadQueue}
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
