import { useCallback, useEffect, useState } from 'react';
import { Minus, Plus, Search, ShoppingCart, Trash2, X } from 'lucide-react';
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

const VIEWS = [
  { key: 'catalog', label: 'Medicine catalog' },
  { key: 'orders', label: 'Order history' },
];

export function PharmacyPage() {
  const toast = useToast();
  const {
    items: cartItems,
    prescriptionId,
    totalAmount,
    totalItems,
    addItem,
    updateQty,
    removeItem,
    clearPrescriptionLink,
    clearCart,
  } = useCart();

  const [view, setView] = useState('catalog');

  // Catalog state
  const [medicines, setMedicines] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [medPage, setMedPage] = useState(1);
  const [medPagination, setMedPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 12 });
  const [loadingMeds, setLoadingMeds] = useState(true);
  const [medError, setMedError] = useState('');

  // Orders state
  const [orders, setOrders] = useState([]);
  const [orderPage, setOrderPage] = useState(1);
  const [orderPagination, setOrderPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 10 });
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [orderError, setOrderError] = useState('');

  const [checkingOut, setCheckingOut] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');

  useEffect(() => {
    api
      .get('/medicines/categories')
      .then((res) => setCategories(res.data.categories || []))
      .catch(() => setCategories([]));
  }, []);

  const fetchMedicines = useCallback(async () => {
    setLoadingMeds(true);
    setMedError('');
    try {
      const params = { page: medPage, limit: 12 };
      if (search) params.search = search;
      if (selectedCategory) params.category = selectedCategory;
      const { data } = await api.get('/medicines', { params });
      setMedicines(data.data || []);
      setMedPagination(data.pagination || { page: 1, totalPages: 1, total: 0, limit: 12 });
    } catch (err) {
      setMedError(getApiErrorMessage(err, 'Could not load pharmacy catalog.'));
    } finally {
      setLoadingMeds(false);
    }
  }, [medPage, search, selectedCategory]);

  const fetchOrders = useCallback(async () => {
    setLoadingOrders(true);
    setOrderError('');
    try {
      const { data } = await api.get('/orders', {
        params: { page: orderPage, limit: 10 },
      });
      setOrders(data.data || []);
      setOrderPagination(data.pagination || { page: 1, totalPages: 1, total: 0, limit: 10 });
    } catch (err) {
      setOrderError(getApiErrorMessage(err, 'Could not load order history.'));
    } finally {
      setLoadingOrders(false);
    }
  }, [orderPage]);

  useEffect(() => {
    fetchMedicines();
  }, [fetchMedicines]);

  useEffect(() => {
    if (view === 'orders') {
      fetchOrders();
    }
  }, [view, fetchOrders]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSearch(searchInput.trim());
    setMedPage(1);
  };

  const handleCheckout = async () => {
    if (cartItems.length === 0) return;
    setCheckingOut(true);
    setCheckoutError('');
    try {
      const payload = {
        items: cartItems.map((i) => ({ medicineId: i.medicineId, qty: i.qty })),
        ...(prescriptionId ? { prescriptionId } : {}),
      };
      const { data } = await api.post('/orders', payload);
      clearCart();
      toast.success(`Order ${data.order.orderCode} placed.`);
      fetchMedicines();
      fetchOrders();
      setView('orders');
    } catch (err) {
      setCheckoutError(getApiErrorMessage(err, 'Could not place pharmacy order.'));
    } finally {
      setCheckingOut(false);
    }
  };

  const renderStockBadge = (med) => {
    if (med.expired) return <Badge status="EXPIRED" />;
    if (med.stock <= 0) return <Badge tone="brick">Out of stock</Badge>;
    if (med.lowStock) return <Badge status="LOW_STOCK" />;
    return <Badge tone="moss">In stock ({med.stock})</Badge>;
  };

  return (
    <section className="space-y-5 text-left">
      <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-medium text-ink">Pharmacy</h1>
          <p className="mt-1 text-sm text-muted">
            Order medicines directly or from your doctor’s prescription, and track deliveries.
          </p>
        </div>

        <div className="inline-flex rounded border border-border bg-surface p-0.5">
          {VIEWS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setView(tab.key)}
              className={`rounded px-4 py-1.5 text-sm font-medium transition-colors ${
                view === tab.key
                  ? 'bg-primary text-surface'
                  : 'text-muted hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {view === 'catalog' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Medicines column */}
          <div className="space-y-4 lg:col-span-8">
            <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted"
                  strokeWidth={1.5}
                />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search medicine name, category, or description"
                  className="w-full rounded border border-border bg-surface py-2 pl-9 pr-3 text-sm text-ink placeholder:text-muted/70 focus:border-primary focus:outline-none"
                />
              </div>
              <Button type="submit" variant="secondary">
                Search
              </Button>
            </form>

            {/* Categories */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('');
                  setMedPage(1);
                }}
                className={`rounded border px-3 py-1 text-xs font-medium transition-colors ${
                  selectedCategory === ''
                    ? 'border-primary bg-primary text-surface'
                    : 'border-border bg-surface text-muted hover:text-ink'
                }`}
              >
                All categories
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat);
                    setMedPage(1);
                  }}
                  className={`rounded border px-3 py-1 text-xs font-medium transition-colors ${
                    selectedCategory === cat
                      ? 'border-primary bg-primary text-surface'
                      : 'border-border bg-surface text-muted hover:text-ink'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <InlineError message={medError} onRetry={fetchMedicines} />

            {loadingMeds ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <CardSkeleton />
                <CardSkeleton />
                <CardSkeleton />
                <CardSkeleton />
              </div>
            ) : medicines.length === 0 ? (
              <EmptyState
                title="No medicines found"
                description="Try clearing your search or choosing another category."
              />
            ) : (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  {medicines.map((med) => {
                    const inCart = cartItems.find((i) => i.medicineId === med.id);
                    const disabled =
                      med.stock <= 0 ||
                      med.expired ||
                      (inCart && inCart.qty >= med.stock);

                    return (
                      <article
                        key={med.id}
                        className="flex flex-col justify-between rounded border border-border bg-surface p-4"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h2 className="text-base font-medium text-ink">
                                {med.name}
                              </h2>
                              <p className="text-xs text-muted">{med.category}</p>
                            </div>
                            {renderStockBadge(med)}
                          </div>
                          {med.description ? (
                            <p className="mt-2 text-xs text-muted line-clamp-2">
                              {med.description}
                            </p>
                          ) : null}
                        </div>

                        <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                          <div>
                            <p className="font-display text-base font-medium tabular-nums text-ink">
                              {formatINR(med.price)}
                            </p>
                            <p className="text-[11px] text-muted">
                              Exp {formatShortDate(med.expiryDate)}
                            </p>
                          </div>

                          <Button
                            size="sm"
                            disabled={disabled}
                            onClick={() => {
                              addItem(med, 1);
                              toast.success(`${med.name} added to cart.`);
                            }}
                          >
                            {med.stock <= 0
                              ? 'Out of stock'
                              : med.expired
                              ? 'Expired'
                              : inCart
                              ? `Add more (${inCart.qty})`
                              : 'Add to cart'}
                          </Button>
                        </div>
                      </article>
                    );
                  })}
                </div>

                <Pagination
                  page={medPagination.page}
                  totalPages={medPagination.totalPages}
                  total={medPagination.total}
                  limit={medPagination.limit}
                  onPageChange={setMedPage}
                />
              </>
            )}
          </div>

          {/* Cart column */}
          <aside className="lg:col-span-4">
            <div className="sticky top-6 rounded border border-border bg-surface p-5">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div className="flex items-center gap-2">
                  <ShoppingCart className="h-4 w-4 text-primary" strokeWidth={1.5} />
                  <h2 className="text-lg font-medium text-ink">
                    Your cart ({totalItems})
                  </h2>
                </div>
                {cartItems.length > 0 ? (
                  <button
                    type="button"
                    onClick={clearCart}
                    className="text-xs text-muted hover:text-status-brick"
                  >
                    Clear
                  </button>
                ) : null}
              </div>

              {prescriptionId ? (
                <div className="mt-3 flex items-center justify-between rounded border border-primary/25 bg-bg px-3 py-2 text-xs">
                  <span className="font-mono text-primary">
                    Linked Rx: RX-{prescriptionId.slice(0, 8).toUpperCase()}
                  </span>
                  <button
                    type="button"
                    onClick={clearPrescriptionLink}
                    className="text-muted hover:text-ink"
                    aria-label="Unlink prescription"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </button>
                </div>
              ) : null}

              <div className="mt-3">
                <InlineError message={checkoutError} />
              </div>

              {cartItems.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted">
                  Your cart is empty. Add medicines from the catalog or load items from a
                  prescription.
                </p>
              ) : (
                <>
                  <div className="mt-3 divide-y divide-border">
                    {cartItems.map((item) => (
                      <div key={item.medicineId} className="py-3 text-xs">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-medium text-ink">{item.name}</p>
                            <p className="text-muted">
                              {formatINR(item.price)} each
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeItem(item.medicineId)}
                            className="text-muted hover:text-status-brick"
                            aria-label={`Remove ${item.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                          </button>
                        </div>

                        <div className="mt-2 flex items-center justify-between">
                          <div className="inline-flex items-center rounded border border-border">
                            <button
                              type="button"
                              onClick={() => updateQty(item.medicineId, item.qty - 1)}
                              className="px-2 py-1 text-muted hover:text-ink"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="h-3 w-3" strokeWidth={1.5} />
                            </button>
                            <span className="px-2.5 font-mono tabular-nums text-ink">
                              {item.qty}
                            </span>
                            <button
                              type="button"
                              disabled={item.stock && item.qty >= item.stock}
                              onClick={() => updateQty(item.medicineId, item.qty + 1)}
                              className="px-2 py-1 text-muted hover:text-ink disabled:opacity-40"
                              aria-label="Increase quantity"
                            >
                              <Plus className="h-3 w-3" strokeWidth={1.5} />
                            </button>
                          </div>

                          <span className="font-mono font-medium tabular-nums text-ink">
                            {formatINR(item.price * item.qty)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 space-y-3 border-t border-border pt-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted">Order total</span>
                      <span className="font-display text-xl font-medium tabular-nums text-ink">
                        {formatINR(totalAmount)}
                      </span>
                    </div>
                    <Button
                      className="w-full"
                      loading={checkingOut}
                      onClick={handleCheckout}
                    >
                      Place pharmacy order
                    </Button>
                  </div>
                </>
              )}
            </div>
          </aside>
        </div>
      ) : (
        <div className="space-y-4">
          <InlineError message={orderError} onRetry={fetchOrders} />

          {loadingOrders ? (
            <div className="space-y-3">
              <CardSkeleton />
              <CardSkeleton />
            </div>
          ) : orders.length === 0 ? (
            <EmptyState
              title="No pharmacy orders yet"
              description="Medicines you order from the catalog or your prescriptions will appear here."
              action={
                <Button variant="secondary" onClick={() => setView('catalog')}>
                  Browse medicines
                </Button>
              }
            />
          ) : (
            <div className="space-y-3">
              {orders.map((order) => (
                <article
                  key={order.id}
                  className="rounded border border-border bg-surface p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-sm font-medium text-ink">
                        {order.orderCode}
                      </span>
                      <Badge status={order.status} />
                      {order.prescriptionId ? (
                        <Badge tone="slate">
                          RX-{order.prescriptionId.slice(0, 8).toUpperCase()}
                        </Badge>
                      ) : null}
                    </div>
                    <div className="text-xs text-muted">
                      Ordered {formatShortDate(order.createdAt)}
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

                  <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
                    <span className="text-xs text-muted">Total paid</span>
                    <span className="font-display text-lg font-medium tabular-nums text-ink">
                      {formatINR(order.totalAmount)}
                    </span>
                  </div>
                </article>
              ))}

              <Pagination
                page={orderPagination.page}
                totalPages={orderPagination.totalPages}
                total={orderPagination.total}
                limit={orderPagination.limit}
                onPageChange={setOrderPage}
              />
            </div>
          )}
        </div>
      )}
    </section>
  );
}
