import { useCallback, useEffect, useState } from 'react';
import { Calendar, Download, FlaskConical, Search, Upload } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/api.js';
import { downloadAuthenticatedFile } from '../../lib/download.js';
import { formatShortDate } from '../../lib/formatters.js';
import { useToast } from '../../context/ToastContext.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { EmptyState } from '../../components/ui/EmptyState.jsx';
import { InlineError } from '../../components/ui/InlineError.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { Pagination } from '../../components/ui/Pagination.jsx';
import { Select } from '../../components/ui/Select.jsx';
import { CardSkeleton } from '../../components/ui/Skeleton.jsx';

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'BOOKED', label: 'Booked' },
  { value: 'SAMPLE_COLLECTED', label: 'Sample collected' },
  { value: 'REPORT_READY', label: 'Report ready' },
];

export function AdminLabsPage() {
  const toast = useToast();
  const [bookings, setBookings] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 12 });
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState('');
  const [downloadingId, setDownloadingId] = useState('');

  const [uploadTarget, setUploadTarget] = useState(null);
  const [reportFile, setReportFile] = useState(null);
  const [uploadError, setUploadError] = useState('');
  const [uploading, setUploading] = useState(false);

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 12 };
      if (statusFilter) params.status = statusFilter;
      if (search) params.search = search;
      const { data } = await api.get('/lab-bookings', { params });
      setBookings(data.data || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0, limit: 12 });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load lab bookings.'));
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, search]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const handleMarkCollected = async (booking) => {
    setUpdatingId(booking.id);
    try {
      await api.patch(`/lab-bookings/${booking.id}/status`, {
        status: 'SAMPLE_COLLECTED',
      });
      toast.success(`${booking.bookingCode} marked sample collected.`);
      fetchBookings();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not update status.'));
    } finally {
      setUpdatingId('');
    }
  };

  const handleUploadReport = async (e) => {
    e.preventDefault();
    if (!uploadTarget || !reportFile) {
      setUploadError('Please select a PDF report file.');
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

  const handleDownload = async (booking) => {
    setDownloadingId(booking.id);
    try {
      await downloadAuthenticatedFile(
        `/lab-bookings/${booking.id}/report`,
        `${booking.bookingCode}-report.pdf`
      );
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not download report.'));
    } finally {
      setDownloadingId('');
    }
  };

  return (
    <section className="space-y-5 text-left">
      <div className="border-b border-border pb-4">
        <h1 className="text-2xl font-medium text-ink">Lab reports &amp; bookings</h1>
        <p className="mt-1 text-sm text-muted">
          Track diagnostic bookings, upload PDF reports, and download ready results.
        </p>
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
              placeholder="Search patient or test name"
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
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            options={STATUS_OPTIONS}
          />
        </div>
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
          description="Lab test bookings across the clinic will appear here."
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
                    onClick={() => handleMarkCollected(b)}
                  >
                    <FlaskConical className="h-3.5 w-3.5" strokeWidth={1.5} />
                    Sample collected
                  </Button>
                ) : null}

                {b.status === 'SAMPLE_COLLECTED' ? (
                  <Button
                    size="sm"
                    onClick={() => {
                      setUploadTarget(b);
                      setReportFile(null);
                      setUploadError('');
                    }}
                  >
                    <Upload className="h-3.5 w-3.5" strokeWidth={1.5} />
                    Upload PDF
                  </Button>
                ) : null}

                {b.status === 'REPORT_READY' && b.downloadUrl ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={downloadingId === b.id}
                    onClick={() => handleDownload(b)}
                  >
                    <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
                    Download PDF
                  </Button>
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
            ? `${uploadTarget.bookingCode} · ${uploadTarget.labTest?.name}`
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
            <Button type="submit" form="admin-upload-lab-form" loading={uploading}>
              Upload &amp; mark ready
            </Button>
          </>
        }
      >
        <form id="admin-upload-lab-form" onSubmit={handleUploadReport} className="space-y-4">
          <InlineError message={uploadError} />
          <input
            type="file"
            accept="application/pdf,.pdf"
            onChange={(e) => setReportFile(e.target.files?.[0] || null)}
            className="block w-full rounded border border-border bg-surface p-2 text-xs text-ink file:mr-3 file:rounded file:border file:border-border file:bg-bg file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-ink"
          />
        </form>
      </Modal>
    </section>
  );
}
