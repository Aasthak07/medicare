import { useCallback, useEffect, useState } from 'react';
import { Edit3, FlaskConical, Plus, Search } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/api.js';
import { formatINR, formatShortDate } from '../../lib/formatters.js';
import { OrderLabTestModal } from '../../components/doctor/OrderLabTestModal.jsx';
import { PrescriptionEditorModal } from '../../components/doctor/PrescriptionEditorModal.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { EmptyState } from '../../components/ui/EmptyState.jsx';
import { InlineError } from '../../components/ui/InlineError.jsx';
import { Pagination } from '../../components/ui/Pagination.jsx';
import { CardSkeleton } from '../../components/ui/Skeleton.jsx';

export function DoctorPrescriptionsPage() {
  const [prescriptions, setPrescriptions] = useState([]);
  const [pendingCompleted, setPendingCompleted] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 10 });
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editingRx, setEditingRx] = useState(null);
  const [newRxAppt, setNewRxAppt] = useState(null);
  const [labTargetRx, setLabTargetRx] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 10 };
      if (search) params.search = search;
      const [rxRes, apptRes] = await Promise.all([
        api.get('/prescriptions', { params }),
        api.get('/appointments', {
          params: { status: 'COMPLETED', limit: 20 },
        }),
      ]);
      setPrescriptions(rxRes.data.data || []);
      setPagination(rxRes.data.pagination || { page: 1, totalPages: 1, total: 0, limit: 10 });
      setPendingCompleted(
        (apptRes.data.data || []).filter((a) => !a.prescriptionId)
      );
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load prescriptions.'));
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <section className="space-y-6 text-left">
      <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-medium text-ink">Prescriptions</h1>
          <p className="mt-1 text-sm text-muted">
            Issue prescriptions for completed consultations, update dosage plans, and
            order follow-up lab tests.
          </p>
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
              placeholder="Search patient, medicine, notes"
              className="w-full rounded border border-border bg-surface py-1.5 pl-9 pr-3 text-sm text-ink placeholder:text-muted/70 focus:border-primary focus:outline-none"
            />
          </div>
          <Button type="submit" variant="secondary" size="sm">
            Search
          </Button>
        </form>
      </div>

      {/* Completed consultations awaiting Rx */}
      {pendingCompleted.length > 0 ? (
        <div className="space-y-2.5 rounded border border-primary/25 bg-surface p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-primary">
            Completed visits awaiting prescription ({pendingCompleted.length})
          </p>
          <div className="divide-y divide-border">
            {pendingCompleted.map((appt) => (
              <div
                key={appt.id}
                className="flex flex-col gap-2 py-2.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="text-xs">
                  <p className="text-sm font-medium text-ink">{appt.patient?.name}</p>
                  <p className="text-muted">
                    {formatShortDate(appt.appointmentDate)} at {appt.slotTime} —{' '}
                    {appt.reason}
                  </p>
                </div>
                <Button size="sm" onClick={() => setNewRxAppt(appt)}>
                  <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
                  Write prescription
                </Button>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <InlineError message={error} onRetry={loadData} />

      {loading ? (
        <div className="space-y-3">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : prescriptions.length === 0 ? (
        <EmptyState
          title="No prescriptions issued yet"
          description="Complete a consultation in Today’s queue or above to issue a prescription."
        />
      ) : (
        <div className="space-y-3">
          {prescriptions.map((rx) => (
            <article
              key={rx.id}
              className="rounded border border-border bg-surface p-5"
            >
              <div className="flex flex-col gap-3 border-b border-border pb-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-medium text-primary">
                      {rx.prescriptionCode}
                    </span>
                    <span className="text-xs text-muted">
                      Issued {formatShortDate(rx.issuedAt)}
                    </span>
                  </div>
                  <h2 className="mt-1 text-lg font-medium text-ink">
                    {rx.patient?.name}
                  </h2>
                  <p className="text-xs text-muted">
                    Visit: {formatShortDate(rx.appointment?.appointmentDate)} ·{' '}
                    {rx.appointment?.reason}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setEditingRx(rx)}
                  >
                    <Edit3 className="h-3.5 w-3.5" strokeWidth={1.5} />
                    Edit prescription
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setLabTargetRx(rx)}
                  >
                    <FlaskConical className="h-3.5 w-3.5" strokeWidth={1.5} />
                    Order lab test
                  </Button>
                </div>
              </div>

              <div className="mt-3 divide-y divide-border text-xs">
                {(rx.items || []).map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2"
                  >
                    <div>
                      <span className="font-medium text-ink">{item.medicineName}</span>
                      <span className="ml-2 text-muted">
                        {item.dose} · {item.frequency} · {item.duration}
                      </span>
                    </div>
                    <span className="font-mono tabular-nums text-ink">
                      Qty {item.quantity} · {formatINR(item.lineTotal)}
                    </span>
                  </div>
                ))}
              </div>

              {rx.notes ? (
                <p className="mt-3 border-t border-border pt-2.5 text-xs text-muted">
                  <span className="font-medium text-ink">Advice:</span> {rx.notes}
                </p>
              ) : null}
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

      <PrescriptionEditorModal
        open={Boolean(editingRx || newRxAppt)}
        onClose={() => {
          setEditingRx(null);
          setNewRxAppt(null);
        }}
        appointment={newRxAppt}
        existingPrescription={editingRx}
        onSaved={loadData}
      />

      <OrderLabTestModal
        open={Boolean(labTargetRx)}
        onClose={() => setLabTargetRx(null)}
        prescriptionId={labTargetRx?.id}
        patientName={labTargetRx?.patient?.name}
      />
    </section>
  );
}
