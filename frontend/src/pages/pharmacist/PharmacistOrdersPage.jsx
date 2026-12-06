import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Search, XCircle } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/api.js';
import { formatINR, formatShortDate } from '../../lib/formatters.js';
import { useToast } from '../../context/ToastContext.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { EmptyState } from '../../components/ui/EmptyState.jsx';
import { InlineError } from '../../components/ui/InlineError.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { Pagination } from '../../components/ui/Pagination.jsx';
import { CardSkeleton } from '../../components/ui/Skeleton.jsx';

const STATUS_TABS = [
  { key: '', label: 'All orders' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'DELIVERED', label: 'Delivered' },
  { key: 'CANCELLED', label: 'Cancelled' },
];

export function PharmacistOrdersPage() {
  const toast = useToast();
  const [statusFilter, setStatusFilter] = useState('PENDING');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 10 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 10 };
      if (statusFilter) params.status = statusFilter;
      if (search) params.search = search;
      const { data } = await api.get('/orders', { params });
      setOrders(data.data || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0, limit: 10 });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load pharmacy orders.'));
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, search]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleUpdateOrder = async (orderId, nextStatus) => {
    setUpdatingId(orderId);
    try {
      await api.patch(`/orders/${orderId}/status`, { status: nextStatus });
      toast.success(
        nextStatus === 'DELIVERED'
          ? 'Order marked delivered.'
          : 'Order cancelled and stock restored.'
      );
      setCancelTarget(null);
      fetchOrders();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not update order status.'));
    } finally {
      setUpdatingId('');
    }
  };

  return (
    <section className="space-y-5 text-left">
      <div className="border-b border-border pb-4">
        <h1 className="text-2xl font-medium text-ink">Pharmacy order fulfilment</h1>
        <p className="mt-1 text-sm text-muted">
          Dispatch pending patient orders or cancel with automatic inventory restoration.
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
              placeholder="Search patient or medicine"
              className="w-full rounded border border-border bg-surface py-1.5 pl-9 pr-3 text-sm text-ink placeholder:text-muted/70 focus:border-primary focus:outline-none"
            />
          </div>
          <Button type="submit" variant="secondary" size="sm">
            Search
          </Button>
        </form>
      </div>

      <InlineError message={error} onRetry={fetchOrders} />

      {loading ? (
        <div className="space-y-3">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : orders.length === 0 ? (
        <EmptyState
          title="No orders in this queue"
          description="Matching pharmacy orders will appear here."
        />
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <article
              key={order.id}
              className="rounded border border-border bg-surface p-5"
            >
              <div className="flex flex-col gap-3 border-b border-border pb-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-medium text-ink">
                      {order.orderCode}
                    </span>
                    <Badge status={order.status} />
                    <span className="text-xs text-muted">
                      {formatShortDate(order.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-ink">
                    {order.patient?.name}
                    {order.patient?.phone ? (
                      <span className="ml-2 font-mono text-xs text-muted">
                        {order.patient.phone}
                      </span>
                    ) : null}
                  </p>
                  {order.patient?.address ? (
                    <p className="text-xs text-muted">{order.patient.address}</p>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="mr-2 font-display text-lg font-medium tabular-nums text-ink">
                    {formatINR(order.totalAmount)}
                  </span>
                  {order.status === 'PENDING' ? (
                    <>
                      <Button
                        size="sm"
                        loading={updatingId === order.id}
                        onClick={() => handleUpdateOrder(order.id, 'DELIVERED')}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                        Mark delivered
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        disabled={updatingId === order.id}
                        onClick={() => setCancelTarget(order)}
                      >
                        <XCircle className="h-3.5 w-3.5" strokeWidth={1.5} />
                        Cancel
                      </Button>
                    </>
                  ) : null}
                </div>
              </div>

              <div className="mt-3 divide-y divide-border text-xs">
                {(order.items || []).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between py-2"
                  >
                    <span className="text-ink">
                      {item.medicineName}{' '}
                      <span className="font-mono text-muted">× {item.qty}</span>
                    </span>
                    <span className="font-mono tabular-nums text-ink">
                      {formatINR(item.lineTotal)}
                    </span>
                  </div>
                ))}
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
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Cancel pharmacy order"
        subtitle={
          cancelTarget
            ? `${cancelTarget.orderCode} · ${cancelTarget.patient?.name}`
            : ''
        }
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setCancelTarget(null)}
              disabled={Boolean(updatingId)}
            >
              Keep order
            </Button>
            <Button
              variant="danger"
              loading={Boolean(updatingId)}
              onClick={() => handleUpdateOrder(cancelTarget.id, 'CANCELLED')}
            >
              Confirm cancellation
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">
          Cancelling this pending order automatically restores all ordered item
          quantities back to active medicine stock.
        </p>
      </Modal>
    </section>
  );
}
