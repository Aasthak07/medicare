import { useCallback, useEffect, useState } from 'react';
import { format } from 'date-fns';
import { Calendar, Clock, Download, FlaskConical, Search } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/api.js';
import { downloadAuthenticatedFile } from '../../lib/download.js';
import { formatINR, formatShortDate } from '../../lib/formatters.js';
import { useToast } from '../../context/ToastContext.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { EmptyState } from '../../components/ui/EmptyState.jsx';
import { InlineError } from '../../components/ui/InlineError.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { Pagination } from '../../components/ui/Pagination.jsx';
import { Select } from '../../components/ui/Select.jsx';
import { CardSkeleton } from '../../components/ui/Skeleton.jsx';

const STATUS_FILTER_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'BOOKED', label: 'Booked' },
  { value: 'SAMPLE_COLLECTED', label: 'Sample collected' },
  { value: 'REPORT_READY', label: 'Report ready' },
];

export function LabTestsPage() {
  const toast = useToast();
  const todayYMD = format(new Date(), 'yyyy-MM-dd');

  const [tests, setTests] = useState([]);
  const [testSearchInput, setTestSearchInput] = useState('');
  const [testSearch, setTestSearch] = useState('');
  const [testPage, setTestPage] = useState(1);
  const [testPagination, setTestPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 10 });
  const [loadingTests, setLoadingTests] = useState(true);
  const [testsError, setTestsError] = useState('');

  const [bookings, setBookings] = useState([]);
  const [bookingStatus, setBookingStatus] = useState('');
  const [bookingPage, setBookingPage] = useState(1);
  const [bookingPagination, setBookingPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 10 });
  const [loadingBookings, setLoadingBookings] = useState(true);
  const [bookingsError, setBookingsError] = useState('');

  const [bookingTarget, setBookingTarget] = useState(null);
  const [bookingDate, setBookingDate] = useState(todayYMD);
  const [bookingSubmitError, setBookingSubmitError] = useState('');
  const [submittingBooking, setSubmittingBooking] = useState(false);
  const [downloadingId, setDownloadingId] = useState('');

  const fetchTests = useCallback(async () => {
    setLoadingTests(true);
    setTestsError('');
    try {
      const params = { page: testPage, limit: 10 };
      if (testSearch) params.search = testSearch;
      const { data } = await api.get('/lab-tests', { params });
      setTests(data.data || []);
      setTestPagination(data.pagination || { page: 1, totalPages: 1, total: 0, limit: 10 });
    } catch (err) {
      setTestsError(getApiErrorMessage(err, 'Could not load lab tests.'));
    } finally {
      setLoadingTests(false);
    }
  }, [testPage, testSearch]);

  const fetchBookings = useCallback(async () => {
    setLoadingBookings(true);
    setBookingsError('');
    try {
      const params = { page: bookingPage, limit: 10 };
      if (bookingStatus) params.status = bookingStatus;
      const { data } = await api.get('/lab-bookings', { params });
      setBookings(data.data || []);
      setBookingPagination(data.pagination || { page: 1, totalPages: 1, total: 0, limit: 10 });
    } catch (err) {
      setBookingsError(getApiErrorMessage(err, 'Could not load lab bookings.'));
    } finally {
      setLoadingBookings(false);
    }
  }, [bookingPage, bookingStatus]);

  useEffect(() => {
    fetchTests();
  }, [fetchTests]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const handleOpenBookModal = (test) => {
    setBookingTarget(test);
    setBookingDate(todayYMD);
    setBookingSubmitError('');
  };

  const handleConfirmBook = async (e) => {
    e.preventDefault();
    if (!bookingTarget) return;
    setSubmittingBooking(true);
    setBookingSubmitError('');
    try {
      const { data } = await api.post('/lab-bookings', {
        labTestId: bookingTarget.id,
        bookingDate,
      });
      toast.success(`Lab test booked (${data.booking.bookingCode}).`);
      setBookingTarget(null);
      fetchBookings();
    } catch (err) {
      setBookingSubmitError(getApiErrorMessage(err, 'Could not book lab test.'));
    } finally {
      setSubmittingBooking(false);
    }
  };

  const handleDownloadReport = async (booking) => {
    setDownloadingId(booking.id);
    try {
      await downloadAuthenticatedFile(
        `/lab-bookings/${booking.id}/report`,
        `${booking.bookingCode}-report.pdf`
      );
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not download lab report.'));
    } finally {
      setDownloadingId('');
    }
  };

  return (
    <section className="space-y-8 text-left">
      <div className="border-b border-border pb-4">
        <h1 className="text-2xl font-medium text-ink">Lab tests &amp; reports</h1>
        <p className="mt-1 text-sm text-muted">
          Book diagnostic tests, track sample collection progress, and download PDF reports.
        </p>
      </div>

      {/* My lab bookings */}
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-medium text-ink">My lab bookings</h2>
          <div className="w-full sm:w-52">
            <Select
              aria-label="Filter bookings by status"
              value={bookingStatus}
              onChange={(e) => {
                setBookingStatus(e.target.value);
                setBookingPage(1);
              }}
              options={STATUS_FILTER_OPTIONS}
            />
          </div>
        </div>

        <InlineError message={bookingsError} onRetry={fetchBookings} />

        {loadingBookings ? (
          <div className="space-y-3">
            <CardSkeleton />
          </div>
        ) : bookings.length === 0 ? (
          <EmptyState
            title="No lab bookings found"
            description="Book a diagnostic test below or ask your doctor to order one."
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
                    {b.orderedByDoctor ? (
                      <span className="text-xs text-muted">
                        Ordered by {b.orderedByDoctor.name}
                      </span>
                    ) : null}
                  </div>
                  <h3 className="text-base font-medium text-ink">{b.labTest?.name}</h3>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-muted">
                    <span className="inline-flex items-center gap-1 font-mono text-ink">
                      <Calendar className="h-3.5 w-3.5 text-primary" strokeWidth={1.5} />
                      {formatShortDate(b.bookingDate)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-primary" strokeWidth={1.5} />
                      Turnaround {b.labTest?.turnaroundHours}h
                    </span>
                    <span className="font-medium tabular-nums text-ink">
                      {formatINR(b.labTest?.price)}
                    </span>
                  </div>
                </div>

                {b.status === 'REPORT_READY' && b.downloadUrl ? (
                  <Button
                    size="sm"
                    loading={downloadingId === b.id}
                    onClick={() => handleDownloadReport(b)}
                  >
                    <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
                    Download report
                  </Button>
                ) : (
                  <span className="text-xs text-muted">
                    {b.status === 'BOOKED'
                      ? 'Awaiting sample collection'
                      : 'Sample collected · processing'}
                  </span>
                )}
              </article>
            ))}

            <Pagination
              page={bookingPagination.page}
              totalPages={bookingPagination.totalPages}
              total={bookingPagination.total}
              limit={bookingPagination.limit}
              onPageChange={setBookingPage}
            />
          </div>
        )}
      </div>

      {/* Available diagnostic tests */}
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-medium text-ink">Available diagnostic tests</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setTestSearch(testSearchInput.trim());
              setTestPage(1);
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
                value={testSearchInput}
                onChange={(e) => setTestSearchInput(e.target.value)}
                placeholder="Search lab tests"
                className="w-full rounded border border-border bg-surface py-1.5 pl-9 pr-3 text-sm text-ink placeholder:text-muted/70 focus:border-primary focus:outline-none"
              />
            </div>
            <Button type="submit" variant="secondary" size="sm">
              Search
            </Button>
          </form>
        </div>

        <InlineError message={testsError} onRetry={fetchTests} />

        {loadingTests ? (
          <div className="grid gap-4 md:grid-cols-2">
            <CardSkeleton />
            <CardSkeleton />
          </div>
        ) : tests.length === 0 ? (
          <EmptyState
            title="No diagnostic tests found"
            description="Adjust your search query to view available tests."
          />
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2">
              {tests.map((test) => (
                <article
                  key={test.id}
                  className="flex flex-col justify-between rounded border border-border bg-surface p-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <FlaskConical
                          className="h-4 w-4 text-primary"
                          strokeWidth={1.5}
                        />
                        <h3 className="text-base font-medium text-ink">{test.name}</h3>
                      </div>
                      <span className="font-display text-base font-medium tabular-nums text-ink">
                        {formatINR(test.price)}
                      </span>
                    </div>
                    {test.description ? (
                      <p className="mt-2 text-xs leading-relaxed text-muted">
                        {test.description}
                      </p>
                    ) : null}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs">
                    <span className="text-muted">
                      Report turnaround: {test.turnaroundHours} hours
                    </span>
                    <Button size="sm" onClick={() => handleOpenBookModal(test)}>
                      Book test
                    </Button>
                  </div>
                </article>
              ))}
            </div>

            <Pagination
              page={testPagination.page}
              totalPages={testPagination.totalPages}
              total={testPagination.total}
              limit={testPagination.limit}
              onPageChange={setTestPage}
            />
          </>
        )}
      </div>

      {/* Book test modal */}
      <Modal
        open={Boolean(bookingTarget)}
        onClose={() => setBookingTarget(null)}
        title="Book diagnostic lab test"
        subtitle={
          bookingTarget
            ? `${bookingTarget.name} · ${formatINR(bookingTarget.price)}`
            : ''
        }
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setBookingTarget(null)}
              disabled={submittingBooking}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="book-lab-form"
              loading={submittingBooking}
            >
              Confirm booking
            </Button>
          </>
        }
      >
        <form id="book-lab-form" onSubmit={handleConfirmBook} className="space-y-4">
          <InlineError message={bookingSubmitError} />
          <Input
            label="Preferred sample collection date"
            type="date"
            min={todayYMD}
            value={bookingDate}
            onChange={(e) => setBookingDate(e.target.value)}
            required
          />
          <p className="text-xs text-muted">
            Turnaround time: {bookingTarget?.turnaroundHours} hours after sample
            collection.
          </p>
        </form>
      </Modal>
    </section>
  );
}
