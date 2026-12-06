import { useCallback, useEffect, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/api.js';
import { downloadAuthenticatedFile } from '../../lib/download.js';
import { formatINR, formatShortDate } from '../../lib/formatters.js';
import { useToast } from '../../context/ToastContext.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { InlineError } from '../../components/ui/InlineError.jsx';
import { Pagination } from '../../components/ui/Pagination.jsx';
import { Select } from '../../components/ui/Select.jsx';
import { Table } from '../../components/ui/Table.jsx';

const ORDER_STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'DELIVERED', label: 'Delivered' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

export function AdminPharmacyPage() {
  const toast = useToast();
  const [tab, setTab] = useState('orders');

  // Orders state
  const [orders, setOrders] = useState([]);
  const [orderPagination, setOrderPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 15 });
  const [orderPage, setOrderPage] = useState(1);
  const [orderStatus, setOrderStatus] = useState('');
  const [orderSearchInput, setOrderSearchInput] = useState('');
  const [orderSearch, setOrderSearch] = useState('');
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [orderError, setOrderError] = useState('');
  const [exporting, setExporting] = useState(false);

  // Medicines state
  const [medicines, setMedicines] = useState([]);
  const [medPagination, setMedPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 15 });
  const [medPage, setMedPage] = useState(1);
  const [medSearchInput, setMedSearchInput] = useState('');
  const [medSearch, setMedSearch] = useState('');
  const [loadingMeds, setLoadingMeds] = useState(false);
  const [medError, setMedError] = useState('');

  const fetchOrders = useCallback(async () => {
    setLoadingOrders(true);
    setOrderError('');
    try {
      const params = { page: orderPage, limit: 15 };
      if (orderStatus) params.status = orderStatus;
      if (orderSearch) params.search = orderSearch;
      const { data } = await api.get('/orders', { params });
      setOrders(data.data || []);
      setOrderPagination(data.pagination || { page: 1, totalPages: 1, total: 0, limit: 15 });
    } catch (err) {
      setOrderError(getApiErrorMessage(err, 'Could not load pharmacy orders.'));
    } finally {
      setLoadingOrders(false);
    }
  }, [orderPage, orderStatus, orderSearch]);

  const fetchMedicines = useCallback(async () => {
    setLoadingMeds(true);
    setMedError('');
    try {
      const params = { page: medPage, limit: 15 };
      if (medSearch) params.search = medSearch;
      const { data } = await api.get('/medicines', { params });
      setMedicines(data.data || []);
      setMedPagination(data.pagination || { page: 1, totalPages: 1, total: 0, limit: 15 });
    } catch (err) {
      setMedError(getApiErrorMessage(err, 'Could not load medicine stock.'));
    } finally {
      setLoadingMeds(false);
    }
  }, [medPage, medSearch]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  useEffect(() => {
    if (tab === 'inventory') {
      fetchMedicines();
    }
  }, [tab, fetchMedicines]);

  const handleExportOrdersCsv = async () => {
    setExporting(true);
    try {
      const params = {};
      if (orderStatus) params.status = orderStatus;
      await downloadAuthenticatedFile(
        '/admin/export/orders',
        'orders-export.csv',
        params
      );
      toast.success('Orders CSV exported.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not export orders CSV.'));
    } finally {
      setExporting(false);
    }
  };

  const orderColumns = [
    {
      key: 'orderCode',
      header: 'Order',
      render: (row) => (
        <div>
          <p className="font-mono text-xs font-medium text-ink">{row.orderCode}</p>
          <p className="text-xs text-muted">{formatShortDate(row.createdAt)}</p>
        </div>
      ),
    },
    {
      key: 'patient',
      header: 'Patient',
      render: (row) => (
        <div>
          <p className="font-medium text-ink">{row.patient?.name}</p>
          <p className="font-mono text-xs text-muted">{row.patient?.phone || '—'}</p>
        </div>
      ),
    },
    {
      key: 'items',
      header: 'Items',
      render: (row) => (
        <span className="text-xs text-ink">
          {(row.items || []).map((i) => `${i.medicineName} ×${i.qty}`).join(', ')}
        </span>
      ),
    },
    {
      key: 'totalAmount',
      header: 'Total',
      numeric: true,
      render: (row) => (
        <span className="font-mono">{formatINR(row.totalAmount)}</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <Badge status={row.status} />,
    },
  ];

  const medColumns = [
    { key: 'name', header: 'Medicine' },
    { key: 'category', header: 'Category' },
    {
      key: 'stock',
      header: 'Stock',
      numeric: true,
      render: (row) => (
        <span className={`font-mono ${row.lowStock ? 'font-medium text-accent' : ''}`}>
          {row.stock}
        </span>
      ),
    },
    {
      key: 'price',
      header: 'Price',
      numeric: true,
      render: (row) => <span className="font-mono">{formatINR(row.price)}</span>,
    },
    {
      key: 'expiryDate',
      header: 'Expiry',
      render: (row) => (
        <span className="font-mono text-xs">{formatShortDate(row.expiryDate)}</span>
      ),
    },
    {
      key: 'alerts',
      header: 'Alert',
      render: (row) => (
        <div className="flex flex-wrap gap-1">
          {row.expired ? <Badge status="EXPIRED" /> : null}
          {row.lowStock ? <Badge status="LOW_STOCK" /> : null}
          {!row.expired && !row.lowStock ? <Badge tone="moss">Healthy</Badge> : null}
        </div>
      ),
    },
  ];

  return (
    <section className="space-y-5 text-left">
      <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-medium text-ink">Pharmacy orders &amp; stock</h1>
          <p className="mt-1 text-sm text-muted">
            Monitor all pharmacy orders, inspect medicine inventory, and export order CSV
            reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded border border-border bg-surface p-0.5">
            <button
              type="button"
              onClick={() => setTab('orders')}
              className={`rounded px-3.5 py-1.5 text-sm font-medium transition-colors ${
                tab === 'orders' ? 'bg-primary text-surface' : 'text-muted hover:text-ink'
              }`}
            >
              Orders
            </button>
            <button
              type="button"
              onClick={() => setTab('inventory')}
              className={`rounded px-3.5 py-1.5 text-sm font-medium transition-colors ${
                tab === 'inventory'
                  ? 'bg-primary text-surface'
                  : 'text-muted hover:text-ink'
              }`}
            >
              Inventory
            </button>
          </div>

          {tab === 'orders' ? (
            <Button
              variant="secondary"
              loading={exporting}
              onClick={handleExportOrdersCsv}
            >
              <Download className="h-4 w-4" strokeWidth={1.5} />
              Export CSV
            </Button>
          ) : null}
        </div>
      </div>

      {tab === 'orders' ? (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setOrderSearch(orderSearchInput.trim());
                setOrderPage(1);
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
                  value={orderSearchInput}
                  onChange={(e) => setOrderSearchInput(e.target.value)}
                  placeholder="Search patient or medicine name"
                  className="w-full rounded border border-border bg-surface py-2 pl-9 pr-3 text-sm text-ink placeholder:text-muted/70 focus:border-primary focus:outline-none"
                />
              </div>
              <Button type="submit" variant="secondary">
                Search
              </Button>
            </form>

            <div className="w-full sm:w-44">
              <Select
                aria-label="Filter order status"
                value={orderStatus}
                onChange={(e) => {
                  setOrderStatus(e.target.value);
                  setOrderPage(1);
                }}
                options={ORDER_STATUS_OPTIONS}
              />
            </div>
          </div>

          <InlineError message={orderError} onRetry={fetchOrders} />

          <Table
            columns={orderColumns}
            data={orders}
            loading={loadingOrders}
            emptyTitle="No orders found"
            emptyDescription="Pharmacy orders matching your filter will appear here."
          />

          <Pagination
            page={orderPagination.page}
            totalPages={orderPagination.totalPages}
            total={orderPagination.total}
            limit={orderPagination.limit}
            onPageChange={setOrderPage}
          />
        </>
      ) : (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setMedSearch(medSearchInput.trim());
              setMedPage(1);
            }}
            className="flex items-center gap-2"
          >
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted"
                strokeWidth={1.5}
              />
              <input
                type="search"
                value={medSearchInput}
                onChange={(e) => setMedSearchInput(e.target.value)}
                placeholder="Search medicine catalog"
                className="w-full rounded border border-border bg-surface py-2 pl-9 pr-3 text-sm text-ink placeholder:text-muted/70 focus:border-primary focus:outline-none"
              />
            </div>
            <Button type="submit" variant="secondary">
              Search
            </Button>
          </form>

          <InlineError message={medError} onRetry={fetchMedicines} />

          <Table
            columns={medColumns}
            data={medicines}
            loading={loadingMeds}
            emptyTitle="No medicines found"
            emptyDescription="Clear your search to inspect inventory."
          />

          <Pagination
            page={medPagination.page}
            totalPages={medPagination.totalPages}
            total={medPagination.total}
            limit={medPagination.limit}
            onPageChange={setMedPage}
          />
        </>
      )}
    </section>
  );
}
