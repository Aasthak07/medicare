import { useCallback, useEffect, useState } from 'react';
import { Edit3, Plus, Search, Trash2 } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/api.js';
import { formatINR, formatShortDate } from '../../lib/formatters.js';
import { useToast } from '../../context/ToastContext.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { InlineError } from '../../components/ui/InlineError.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { Pagination } from '../../components/ui/Pagination.jsx';
import { Select } from '../../components/ui/Select.jsx';
import { Table } from '../../components/ui/Table.jsx';

const EMPTY_FORM = {
  name: '',
  category: '',
  description: '',
  price: '',
  stock: '',
  expiryDate: '',
};

export function PharmacistInventoryPage() {
  const toast = useToast();

  const [medicines, setMedicines] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 12 });
  const [page, setPage] = useState(1);

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingMed, setEditingMed] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadCategories = useCallback(() => {
    api
      .get('/medicines/categories')
      .then((res) => setCategories(res.data.categories || []))
      .catch(() => setCategories([]));
  }, []);

  const fetchMedicines = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 12 };
      if (search) params.search = search;
      if (category) params.category = category;
      if (lowStockOnly) params.lowStockOnly = 'true';
      const { data } = await api.get('/medicines', { params });
      setMedicines(data.data || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0, limit: 12 });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load medicine inventory.'));
    } finally {
      setLoading(false);
    }
  }, [page, search, category, lowStockOnly]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    fetchMedicines();
  }, [fetchMedicines]);

  const openAddModal = () => {
    setEditingMed(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (med) => {
    setEditingMed(med);
    setForm({
      name: med.name || '',
      category: med.category || '',
      description: med.description || '',
      price: String(med.price ?? ''),
      stock: String(med.stock ?? ''),
      expiryDate: med.expiryDate || '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        category: form.category.trim(),
        description: form.description.trim() || undefined,
        price: Number(form.price),
        stock: Number(form.stock),
        expiryDate: form.expiryDate,
      };
      if (editingMed) {
        await api.put(`/medicines/${editingMed.id}`, payload);
        toast.success('Medicine updated.');
      } else {
        await api.post('/medicines', payload);
        toast.success('Medicine added to catalog.');
      }
      setModalOpen(false);
      loadCategories();
      fetchMedicines();
    } catch (err) {
      setFormError(getApiErrorMessage(err, 'Could not save medicine.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/medicines/${deleteTarget.id}`);
      toast.success(`${deleteTarget.name} deactivated.`);
      setDeleteTarget(null);
      loadCategories();
      fetchMedicines();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not remove medicine.'));
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'name',
      header: 'Medicine',
      render: (row) => (
        <div>
          <p className="font-medium text-ink">{row.name}</p>
          {row.description ? (
            <p className="max-w-xs truncate text-xs text-muted">{row.description}</p>
          ) : null}
        </div>
      ),
    },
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
      header: 'Status',
      render: (row) => (
        <div className="flex flex-wrap gap-1.5">
          {row.expired ? <Badge status="EXPIRED" /> : null}
          {row.lowStock ? <Badge status="LOW_STOCK" /> : null}
          {!row.expired && !row.lowStock ? <Badge tone="moss">Healthy</Badge> : null}
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="flex justify-end gap-1.5">
          <Button variant="secondary" size="sm" onClick={() => openEditModal(row)}>
            <Edit3 className="h-3.5 w-3.5" strokeWidth={1.5} />
            Edit
          </Button>
          <Button variant="danger" size="sm" onClick={() => setDeleteTarget(row)}>
            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
            Remove
          </Button>
        </div>
      ),
    },
  ];

  return (
    <section className="space-y-5 text-left">
      <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-medium text-ink">Medicine inventory</h1>
          <p className="mt-1 text-sm text-muted">
            Manage pharmacy catalog, restock quantities, pricing, and expiry dates.
          </p>
        </div>
        <Button onClick={openAddModal}>
          <Plus className="h-4 w-4" strokeWidth={1.5} />
          Add medicine
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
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
              placeholder="Search medicine name, category, description"
              className="w-full rounded border border-border bg-surface py-2 pl-9 pr-3 text-sm text-ink placeholder:text-muted/70 focus:border-primary focus:outline-none"
            />
          </div>
          <Button type="submit" variant="secondary">
            Search
          </Button>
        </form>

        <div className="flex flex-wrap items-center gap-3">
          <div className="w-48">
            <Select
              aria-label="Filter by category"
              placeholder="All categories"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              options={categories.map((c) => ({ value: c, label: c }))}
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-ink">
            <input
              type="checkbox"
              checked={lowStockOnly}
              onChange={(e) => {
                setLowStockOnly(e.target.checked);
                setPage(1);
              }}
              className="h-4 w-4 rounded border-border text-primary"
            />
            Low stock (&lt; 10)
          </label>
        </div>
      </div>

      <InlineError message={error} onRetry={fetchMedicines} />

      <Table
        columns={columns}
        data={medicines}
        loading={loading}
        emptyTitle="No medicines matched"
        emptyDescription="Add a medicine or clear your active search and category filters."
      />

      <Pagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        total={pagination.total}
        limit={pagination.limit}
        onPageChange={setPage}
      />

      {/* Add / Edit Medicine Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingMed ? `Edit ${editingMed.name}` : 'Add new medicine'}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setModalOpen(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" form="medicine-crud-form" loading={saving}>
              {editingMed ? 'Save changes' : 'Create medicine'}
            </Button>
          </>
        }
      >
        <form id="medicine-crud-form" onSubmit={handleSave} className="space-y-4">
          <InlineError message={formError} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Medicine name"
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
            <Input
              label="Category"
              required
              placeholder="e.g. Analgesic, Antibiotic"
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
            />
          </div>
          <Input
            label="Description (optional)"
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          />
          <div className="grid gap-3 sm:grid-cols-3">
            <Input
              label="Unit price (INR)"
              type="number"
              step="0.01"
              min="0.01"
              required
              value={form.price}
              onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
            />
            <Input
              label="Stock quantity"
              type="number"
              min="0"
              required
              value={form.stock}
              onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value }))}
            />
            <Input
              label="Expiry date"
              type="date"
              required
              value={form.expiryDate}
              onChange={(e) => setForm((f) => ({ ...f, expiryDate: e.target.value }))}
            />
          </div>
        </form>
      </Modal>

      {/* Deactivate confirmation */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Remove medicine from active catalog"
        subtitle={deleteTarget?.name || ''}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
            >
              Keep medicine
            </Button>
            <Button variant="danger" onClick={handleDelete} loading={deleting}>
              Confirm remove
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">
          This marks the medicine inactive so it can no longer be ordered or prescribed,
          while preserving historical order and prescription records.
        </p>
      </Modal>
    </section>
  );
}
