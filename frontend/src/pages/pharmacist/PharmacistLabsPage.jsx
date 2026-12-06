import { useCallback, useEffect, useState } from 'react';
import { Calendar, FlaskConical, Search, Upload } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/api.js';
import { formatShortDate } from '../../lib/formatters.js';
import { useToast } from '../../context/ToastContext.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { EmptyState } from '../../components/ui/EmptyState.jsx';
import { InlineError } from '../../components/ui/InlineError.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { Pagination } from '../../components/ui/Pagination.jsx';
import { CardSkeleton } from '../../components/ui/Skeleton.jsx';

const STATUS_TABS = [
  { key: '', label: 'All bookings' },
  { key: 'BOOKED', label: 'Booked' },
  { key: 'SAMPLE_COLLECTED', label: 'Sample collected' },
  { key: 'REPORT_READY', label: 'Report ready' },
];

export function PharmacistLabsPage() {
  const toast = useToast();
  const [statusFilter, setStatusFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [bookings, setBookings] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 10 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState('');

  const [uploadTarget, setUploadTarget] = useState(null);
  const [reportFile, setReportFile] = useState(null);
  const [uploadError, setUploadError] = useState('');
  const [uploading, setUploading] = useState(false);

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 10 };
      if (statusFilter) params.status = statusFilter;
      if (search) params.search = search;
      const { data } = await api.get('/lab-bookings', { params });
      setBookings(data.data || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0, limit: 10 });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load lab bookings.'));
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, search]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const handleMarkSampleCollected = async (booking) => {
    setUpdatingId(booking.id);
    try {
      await api.patch(`/lab-bookings/${booking.id}/status`, {
        status: 'SAMPLE_COLLECTED',
      });
      toast.success(`${booking.bookingCode} marked sample collected.`);
      fetchBookings();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not update lab booking status.'));
    } finally {
      setUpdatingId('');
    }
  };

  const handleOpenUploadModal = (booking) => {
    setUploadTarget(booking);
    setReportFile(null);
    setUploadError('');
  };

  const handleUploadReport = async (e) => {
    e.preventDefault();
    if (!uploadTarget) return;
    if (!reportFile) {
      setUploadError('Please select a PDF lab report file (max 5 MB).');
      return;
    }

    setUploading(true);
    setUploadError('');
    try {
      const formData = new FormData();
      formData.append('status', 'REPORT_READY');
      formData.append('report', reportFile);
      await api.patch(`/lab-bookings/${uploadTarget.id}/status`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(`Report uploaded for ${uploadTarget.bookingCode}.`);
      setUploadTarget(null);
      fetchBookings();
    } catch (err) {
      setUploadError(getApiErrorMessage(err, 'Could not upload PDF report.'));
    } finally {
      setUploading(false);
    }
  };

  return (
    <section className="space-y-5 text-left">
      <div className="border-b border-border pb-4">
        <h1 className="text-2xl font-medium text-ink">Lab sample &amp; report queue</h1>
        <p className="mt-1 text-sm text-muted">
          Record sample collection and upload final diagnostic PDF reports.
        </p>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="inline-flex flex-wrap rounded border border-border bg-surface p-0.5">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.key || 'ALL'}
              type="button"
              onClick={() => {
                setStatusFilter(tab.key);
                setPage(1);
              }}
              className={`rounded px-3.5 py-1.5 text-sm font-medium transition-colors ${
                statusFilter === tab.key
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
              placeholder="Search patient or test name"
              className="w-full rounded border border-border bg-surface py-1.5 pl-9 pr-3 text-sm text-ink placeholder:text-muted/70 focus:border-primary focus:outline-none"
            />
          </div>
          <Button type="submit" variant="secondary" size="sm">
            Search
          </Button>
        </form>
      </div>

      <InlineError message={error} onRetry={fetchBookings} />

      {loading ? (
        <div className="space-y-3">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : bookings.length === 0 ? (
        <EmptyState
          title="No lab bookings found"
          description="Scheduled diagnostic bookings will appear here."
        />
      ) : (
        <div className="space-y-3">
          {bookings.map((b) => (
            <article
              key={b.id}
              className="flex flex-col gap-3 rounded border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-medium text-primary">
                    {b.bookingCode}
                  </span>
                  <Badge status={b.status} />
                </div>
                <h2 className="text-base font-medium text-ink">{b.labTest?.name}</h2>
                <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
                  <span className="font-medium text-ink">{b.patient?.name}</span>
                  {b.patient?.phone ? (
                    <span className="font-mono">{b.patient.phone}</span>
                  ) : null}
                  <span className="inline-flex items-center gap-1 font-mono text-ink">
                    <Calendar className="h-3.5 w-3.5 text-primary" strokeWidth={1.5} />
                    {formatShortDate(b.bookingDate)}
                  </span>
                  {b.orderedByDoctor ? (
                    <span>Ordered by {b.orderedByDoctor.name}</span>
                  ) : null}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {b.status === 'BOOKED' ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={updatingId === b.id}
                    onClick={() => handleMarkSampleCollected(b)}
                  >
                    <FlaskConical className="h-3.5 w-3.5" strokeWidth={1.5} />
                    Mark sample collected
                  </Button>
                ) : null}

                {b.status === 'SAMPLE_COLLECTED' ? (
                  <Button size="sm" onClick={() => handleOpenUploadModal(b)}>
                    <Upload className="h-3.5 w-3.5" strokeWidth={1.5} />
                    Upload PDF report
                  </Button>
                ) : null}

                {b.status === 'REPORT_READY' ? (
                  <span className="font-mono text-xs text-status-moss">
                    PDF published
                  </span>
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

      <Modal
        open={Boolean(uploadTarget)}
        onClose={() => setUploadTarget(null)}
        title="Upload diagnostic report (PDF)"
        subtitle={
          uploadTarget
            ? `${uploadTarget.bookingCode} · ${uploadTarget.labTest?.name} · ${uploadTarget.patient?.name}`
            : ''
        }
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setUploadTarget(null)}
              disabled={uploading}
            >
              Cancel
            </Button>
            <Button type="submit" form="upload-lab-pdf-form" loading={uploading}>
              Upload &amp; mark ready
            </Button>
          </>
        }
      >
        <form id="upload-lab-pdf-form" onSubmit={handleUploadReport} className="space-y-4">
          <InlineError message={uploadError} />
          <div>
            <label className="mb-1.5 block text-xs font-medium text-ink">
              Diagnostic report PDF (max 5 MB)
            </label>
            <input
              type="file"
              accept="application/pdf,.pdf"
              onChange={(e) => setReportFile(e.target.files?.[0] || null)}
              className="block w-full rounded border border-border bg-surface p-2 text-xs text-ink file:mr-3 file:rounded file:border file:border-border file:bg-bg file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-ink"
            />
          </div>
        </form>
      </Modal>
    </section>
  );
}
