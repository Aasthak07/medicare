import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Printer, Search, ShoppingBag } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/api.js';
import { formatINR, formatShortDate } from '../../lib/formatters.js';
import { useCart } from '../../context/CartContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { EmptyState } from '../../components/ui/EmptyState.jsx';
import { InlineError } from '../../components/ui/InlineError.jsx';
import { Pagination } from '../../components/ui/Pagination.jsx';
import { CardSkeleton } from '../../components/ui/Skeleton.jsx';

export function MyPrescriptionsPage() {
  const { id: routePrescriptionId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { loadFromPrescription } = useCart();

  const [prescriptions, setPrescriptions] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 10 });
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState('');

  const [selectedRx, setSelectedRx] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState('');

  const fetchPrescriptions = useCallback(async () => {
    setLoadingList(true);
    setListError('');
    try {
      const params = { page, limit: 10 };
      if (search) params.search = search;
      const { data } = await api.get('/prescriptions', { params });
      setPrescriptions(data.data || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0, limit: 10 });
    } catch (err) {
      setListError(getApiErrorMessage(err, 'Could not load prescriptions.'));
    } finally {
      setLoadingList(false);
    }
  }, [page, search]);

  useEffect(() => {
    fetchPrescriptions();
  }, [fetchPrescriptions]);

  const loadDetail = useCallback(async (rxId) => {
    if (!rxId) {
      setSelectedRx(null);
      setDetailError('');
      return;
    }
    setLoadingDetail(true);
    setDetailError('');
    try {
      const { data } = await api.get(`/prescriptions/${rxId}`);
      setSelectedRx(data.prescription);
    } catch (err) {
      setDetailError(getApiErrorMessage(err, 'Could not load prescription details.'));
      setSelectedRx(null);
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  useEffect(() => {
    if (routePrescriptionId) {
      loadDetail(routePrescriptionId);
    } else if (!loadingList && prescriptions.length > 0 && !selectedRx) {
      setSelectedRx(prescriptions[0]);
    }
  }, [routePrescriptionId, loadDetail, loadingList, prescriptions, selectedRx]);

  const handleSelectRx = (rx) => {
    if (routePrescriptionId) {
      navigate(`/patient/prescriptions/${rx.id}`);
    } else {
      setSelectedRx(rx);
      setDetailError('');
    }
  };

  const handleOrderMedicines = (rx) => {
    if (!rx) return;
    const { addedCount, skipped } = loadFromPrescription(rx);
    if (addedCount === 0) {
      toast.error(
        'None of the prescribed medicines are currently in stock or active.'
      );
      return;
    }
    if (skipped.length > 0) {
      toast.warning(
        `Added ${addedCount} item(s) to cart. Skipped unavailable: ${skipped.join(', ')}.`
      );
    } else {
      toast.success(`Loaded ${addedCount} prescribed medicine(s) into cart.`);
    }
    navigate('/patient/pharmacy');
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
  };

  return (
    <section className="space-y-5 text-left">
      <div className="flex flex-col gap-3 border-b border-border pb-4 print:hidden sm:flex-row sm:items-end sm:justify-between">
        <div>
          {routePrescriptionId ? (
            <button
              type="button"
              onClick={() => navigate('/patient/prescriptions')}
              className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
              All prescriptions
            </button>
          ) : null}
          <h1 className="text-2xl font-medium text-ink">My prescriptions</h1>
          <p className="mt-1 text-sm text-muted">
            Review clinical dosage instructions, print prescriptions, or order medicines.
          </p>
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
              placeholder="Search doctor, medicine, notes"
              className="w-full rounded border border-border bg-surface py-1.5 pl-9 pr-3 text-sm text-ink placeholder:text-muted/70 focus:border-primary focus:outline-none"
            />
          </div>
          <Button type="submit" variant="secondary" size="sm">
            Search
          </Button>
        </form>
      </div>

      <InlineError message={listError} onRetry={fetchPrescriptions} />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left list (hidden when printing) */}
        <div className="space-y-3 print:hidden lg:col-span-5">
          {loadingList ? (
            <div className="space-y-3">
              <CardSkeleton />
              <CardSkeleton />
            </div>
          ) : prescriptions.length === 0 ? (
            <EmptyState
              title="No prescriptions issued"
              description="Prescriptions issued after completed consultations will appear here."
            />
          ) : (
            <>
              <div className="space-y-2.5">
                {prescriptions.map((rx) => {
                  const active = selectedRx?.id === rx.id;
                  return (
                    <button
                      key={rx.id}
                      type="button"
                      onClick={() => handleSelectRx(rx)}
                      className={`w-full rounded border p-4 text-left transition-colors ${
                        active
                          ? 'border-primary bg-surface'
                          : 'border-border bg-surface hover:border-ink/30'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-medium text-primary">
                          {rx.prescriptionCode}
                        </span>
                        <span className="text-xs text-muted">
                          {formatShortDate(rx.issuedAt)}
                        </span>
                      </div>
                      <p className="mt-1.5 font-medium text-ink">{rx.doctor?.name}</p>
                      <p className="text-xs text-muted">{rx.doctor?.specialization}</p>
                      <div className="mt-2.5 flex items-center justify-between border-t border-border pt-2 text-xs text-muted">
                        <span>{rx.items?.length || 0} medicine(s)</span>
                        <span className="font-medium tabular-nums text-ink">
                          Est. {formatINR(rx.estimatedTotal)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <Pagination
                page={pagination.page}
                totalPages={pagination.totalPages}
                total={pagination.total}
                limit={pagination.limit}
                onPageChange={setPage}
              />
            </>
          )}
        </div>

        {/* Right detail / printable clinical sheet */}
        <div className="print:col-span-12 lg:col-span-7">
          {loadingDetail ? (
            <CardSkeleton />
          ) : detailError ? (
            <InlineError message={detailError} />
          ) : selectedRx ? (
            <article className="rounded border border-border bg-surface p-6 print:border-0 print:p-0">
              {/* Action bar */}
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4 print:hidden">
                <span className="font-mono text-xs font-medium text-muted">
                  {selectedRx.prescriptionCode}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => window.print()}
                  >
                    <Printer className="h-3.5 w-3.5" strokeWidth={1.5} />
                    Print
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => handleOrderMedicines(selectedRx)}
                  >
                    <ShoppingBag className="h-3.5 w-3.5" strokeWidth={1.5} />
                    Order medicines
                  </Button>
                </div>
              </div>

              {/* Printable header */}
              <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h2 className="font-display text-xl font-semibold text-ink">
                    {selectedRx.printable?.clinicName || 'MediCare Hospital & Pharmacy'}
                  </h2>
                  <p className="text-xs text-muted">
                    {selectedRx.printable?.clinicSubtitle ||
                      'Outpatient Clinical Prescription'}
                  </p>
                </div>
                <div className="text-xs sm:text-right">
                  <p className="font-mono font-medium text-ink">
                    {selectedRx.prescriptionCode}
                  </p>
                  <p className="text-muted">
                    Issued {formatShortDate(selectedRx.issuedAt)}
                  </p>
                </div>
              </div>

              {/* Doctor & Patient block */}
              <div className="mt-4 grid gap-4 rounded border border-border bg-bg/40 p-4 text-xs sm:grid-cols-2 print:bg-transparent">
                <div>
                  <p className="font-medium uppercase tracking-wide text-muted">
                    Prescribing physician
                  </p>
                  <p className="mt-1 text-sm font-medium text-ink">
                    {selectedRx.doctor?.name}
                  </p>
                  <p className="text-muted">
                    {selectedRx.doctor?.specialization} ·{' '}
                    {selectedRx.doctor?.qualifications}
                  </p>
                  {selectedRx.doctor?.phone ? (
                    <p className="mt-0.5 font-mono text-muted">
                      {selectedRx.doctor.phone}
                    </p>
                  ) : null}
                </div>

                <div>
                  <p className="font-medium uppercase tracking-wide text-muted">
                    Patient
                  </p>
                  <p className="mt-1 text-sm font-medium text-ink">
                    {selectedRx.patient?.name}
                  </p>
                  <p className="text-muted">
                    {[
                      selectedRx.patient?.age ? `${selectedRx.patient.age} yrs` : null,
                      selectedRx.patient?.gender,
                      selectedRx.patient?.bloodGroup
                        ? `Blood ${selectedRx.patient.bloodGroup}`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(' · ') || 'Patient record'}
                  </p>
                  {selectedRx.patient?.allergies ? (
                    <p className="mt-0.5 text-accent">
                      Allergies: {selectedRx.patient.allergies}
                    </p>
                  ) : null}
                </div>
              </div>

              {/* Visit context */}
              <div className="mt-4 text-xs text-muted">
                Consultation:{' '}
                <span className="font-medium text-ink">
                  {formatShortDate(selectedRx.appointment?.appointmentDate)} at{' '}
                  {selectedRx.appointment?.slotTime}
                </span>{' '}
                — {selectedRx.appointment?.reason}
              </div>

              {/* Medicines table */}
              <div className="mt-4 overflow-x-auto rounded border border-border">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-border bg-bg/60 text-muted print:bg-transparent">
                      <th className="px-3 py-2 font-medium uppercase">Medicine</th>
                      <th className="px-3 py-2 font-medium uppercase">Dose</th>
                      <th className="px-3 py-2 font-medium uppercase">Frequency</th>
                      <th className="px-3 py-2 font-medium uppercase">Duration</th>
                      <th className="px-3 py-2 text-right font-medium uppercase">Qty</th>
                      <th className="px-3 py-2 text-right font-medium uppercase print:hidden">
                        Est. price
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {(selectedRx.items || []).map((item) => (
                      <tr key={item.id}>
                        <td className="px-3 py-2.5">
                          <p className="font-medium text-ink">{item.medicineName}</p>
                          <div className="mt-0.5 flex flex-wrap gap-1 print:hidden">
                            {item.expired ? <Badge status="EXPIRED" /> : null}
                            {!item.expired && item.stock <= 0 ? (
                              <Badge tone="brick">Out of stock</Badge>
                            ) : null}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-ink">{item.dose}</td>
                        <td className="px-3 py-2.5 text-ink">{item.frequency}</td>
                        <td className="px-3 py-2.5 text-ink">{item.duration}</td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums text-ink">
                          {item.quantity}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums text-ink print:hidden">
                          {formatINR(item.lineTotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Advice / notes */}
              {selectedRx.notes ? (
                <div className="mt-4 rounded border border-border bg-bg/40 p-3.5 print:bg-transparent">
                  <p className="text-xs font-medium uppercase tracking-wide text-muted">
                    Clinical advice &amp; notes
                  </p>
                  <p className="mt-1 whitespace-pre-line text-sm text-ink">
                    {selectedRx.notes}
                  </p>
                </div>
              ) : null}

              <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs text-muted">
                <span>Estimated pharmacy subtotal</span>
                <span className="font-display text-base font-medium tabular-nums text-ink">
                  {formatINR(selectedRx.estimatedTotal)}
                </span>
              </div>
            </article>
          ) : (
            <EmptyState
              title="Select a prescription"
              description="Choose a prescription from the list to inspect dosage details, print, or order medicines."
            />
          )}
        </div>
      </div>
    </section>
  );
}
