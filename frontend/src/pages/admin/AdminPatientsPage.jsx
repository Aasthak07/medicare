import { useCallback, useEffect, useState } from 'react';
import { Edit3, Plus, Power, Search } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { InlineError } from '../../components/ui/InlineError.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { Pagination } from '../../components/ui/Pagination.jsx';
import { Select } from '../../components/ui/Select.jsx';
import { Table } from '../../components/ui/Table.jsx';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(
  (bg) => ({ value: bg, label: bg })
);

const EMPTY_PATIENT_FORM = {
  name: '',
  email: '',
  password: '',
  phone: '',
  age: '',
  gender: '',
  bloodGroup: '',
  address: '',
  allergies: '',
  emergencyContact: '',
};

export function AdminPatientsPage() {
  const toast = useToast();
  const [patients, setPatients] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 10 });
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [togglingId, setTogglingId] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPat, setEditingPat] = useState(null);
  const [form, setForm] = useState(EMPTY_PATIENT_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchPatients = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 10 };
      if (search) params.search = search;
      if (statusFilter) params.isActive = statusFilter;
      const { data } = await api.get('/admin/patients', { params });
      setPatients(data.data || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0, limit: 10 });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load patients.'));
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    fetchPatients();
  }, [fetchPatients]);

  const openAddModal = () => {
    setEditingPat(null);
    setForm(EMPTY_PATIENT_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (pat) => {
    setEditingPat(pat);
    setForm({
      name: pat.name || '',
      email: pat.email || '',
      password: '',
      phone: (pat.phone || '').replace(/\D/g, '').slice(-10),
      age: pat.age !== null && pat.age !== undefined ? String(pat.age) : '',
      gender: pat.gender || '',
      bloodGroup: pat.bloodGroup || '',
      address: pat.address || '',
      allergies: pat.allergies || '',
      emergencyContact: pat.emergencyContact || '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      const shared = {
        name: form.name.trim(),
        phone: form.phone.trim(),
        ...(form.age !== '' ? { age: Number(form.age) } : {}),
        ...(form.gender.trim() ? { gender: form.gender.trim() } : {}),
        ...(form.bloodGroup ? { bloodGroup: form.bloodGroup } : {}),
        ...(form.address.trim() ? { address: form.address.trim() } : {}),
        ...(form.allergies.trim() ? { allergies: form.allergies.trim() } : {}),
        ...(form.emergencyContact.trim()
          ? { emergencyContact: form.emergencyContact.trim() }
          : {}),
      };

      if (editingPat) {
        await api.put(`/admin/patients/${editingPat.id}`, shared);
        toast.success('Patient record updated.');
      } else {
        await api.post('/admin/patients', {
          ...shared,
          email: form.email.trim(),
          password: form.password,
        });
        toast.success('Patient account created.');
      }
      setModalOpen(false);
      fetchPatients();
    } catch (err) {
      setFormError(getApiErrorMessage(err, 'Could not save patient.'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (pat) => {
    setTogglingId(pat.id);
    try {
      await api.patch(`/admin/patients/${pat.id}/status`, {
        isActive: !pat.isActive,
      });
      toast.success(
        pat.isActive ? `${pat.name} deactivated.` : `${pat.name} reactivated.`
      );
      fetchPatients();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not update patient status.'));
    } finally {
      setTogglingId('');
    }
  };

  const columns = [
    {
      key: 'name',
      header: 'Patient',
      render: (row) => (
        <div>
          <p className="font-medium text-ink">{row.name}</p>
          <p className="font-mono text-xs text-muted">
            {row.email} {row.phone ? `· ${row.phone}` : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'demographics',
      header: 'Demographics',
      render: (row) => (
        <span className="text-xs text-muted">
          {[
            row.age ? `${row.age} yrs` : null,
            row.gender,
            row.bloodGroup ? `Blood ${row.bloodGroup}` : null,
          ]
            .filter(Boolean)
            .join(' · ') || '—'}
        </span>
      ),
    },
    {
      key: 'allergies',
      header: 'Allergies',
      render: (row) =>
        row.allergies ? (
          <span className="text-xs text-accent">{row.allergies}</span>
        ) : (
          <span className="text-xs text-muted">None listed</span>
        ),
    },
    {
      key: 'isActive',
      header: 'Status',
      render: (row) => <Badge status={row.isActive ? 'ACTIVE' : 'INACTIVE'} />,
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
          <Button
            variant={row.isActive ? 'danger' : 'secondary'}
            size="sm"
            loading={togglingId === row.id}
            onClick={() => handleToggleStatus(row)}
          >
            <Power className="h-3.5 w-3.5" strokeWidth={1.5} />
            {row.isActive ? 'Deactivate' : 'Activate'}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <section className="space-y-5 text-left">
      <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-medium text-ink">Patients management</h1>
          <p className="mt-1 text-sm text-muted">
            Create, edit, and activate or deactivate registered patient accounts.
          </p>
        </div>
        <Button onClick={openAddModal}>
          <Plus className="h-4 w-4" strokeWidth={1.5} />
          Add patient
        </Button>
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
              placeholder="Search name, email, phone, blood group"
              className="w-full rounded border border-border bg-surface py-2 pl-9 pr-3 text-sm text-ink placeholder:text-muted/70 focus:border-primary focus:outline-none"
            />
          </div>
          <Button type="submit" variant="secondary">
            Search
          </Button>
        </form>

        <div className="w-full sm:w-44">
          <Select
            aria-label="Filter status"
            placeholder="All statuses"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            options={[
              { value: 'true', label: 'Active' },
              { value: 'false', label: 'Inactive' },
            ]}
          />
        </div>
      </div>

      <InlineError message={error} onRetry={fetchPatients} />

      <Table
        columns={columns}
        data={patients}
        loading={loading}
        emptyTitle="No patients found"
        emptyDescription="Add a patient or clear your search filter."
      />

      <Pagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        total={pagination.total}
        limit={pagination.limit}
        onPageChange={setPage}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingPat ? `Edit ${editingPat.name}` : 'Register new patient'}
        maxWidthClass="max-w-xl"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setModalOpen(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" form="admin-patient-form" loading={saving}>
              {editingPat ? 'Save changes' : 'Create patient'}
            </Button>
          </>
        }
      >
        <form id="admin-patient-form" onSubmit={handleSave} className="space-y-4">
          <InlineError message={formError} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Full name"
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
            <Input
              label="Mobile (10 digits)"
              required
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
            />
          </div>

          {!editingPat ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Email"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              />
              <Input
                label="Initial password"
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
              />
            </div>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-3">
            <Input
              label="Age"
              type="number"
              min="0"
              max="130"
              value={form.age}
              onChange={(e) => setForm((f) => ({ ...f, age: e.target.value }))}
            />
            <Input
              label="Gender"
              value={form.gender}
              onChange={(e) => setForm((f) => ({ ...f, gender: e.target.value }))}
            />
            <Select
              label="Blood group"
              placeholder="Select"
              value={form.bloodGroup}
              onChange={(e) => setForm((f) => ({ ...f, bloodGroup: e.target.value }))}
              options={BLOOD_GROUPS}
            />
          </div>

          <Input
            label="Address"
            value={form.address}
            onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Allergies"
              value={form.allergies}
              onChange={(e) => setForm((f) => ({ ...f, allergies: e.target.value }))}
            />
            <Input
              label="Emergency contact"
              value={form.emergencyContact}
              onChange={(e) =>
                setForm((f) => ({ ...f, emergencyContact: e.target.value }))
              }
            />
          </div>
        </form>
      </Modal>
    </section>
  );
}
