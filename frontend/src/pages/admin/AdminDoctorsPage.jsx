import { useCallback, useEffect, useState } from 'react';
import { Edit3, Plus, Power, Search } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/api.js';
import { formatINR } from '../../lib/formatters.js';
import { useToast } from '../../context/ToastContext.jsx';
import { DoctorTimingsFields } from '../../components/doctor/DoctorTimingsFields.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { InlineError } from '../../components/ui/InlineError.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { Pagination } from '../../components/ui/Pagination.jsx';
import { Select } from '../../components/ui/Select.jsx';
import { Table } from '../../components/ui/Table.jsx';

const DEFAULT_TIMINGS = {
  days: ['MON', 'TUE', 'WED', 'THU', 'FRI'],
  start: '10:00',
  end: '17:00',
  slotMinutes: 30,
  breakStart: '13:00',
  breakEnd: '14:00',
};

const EMPTY_DOCTOR_FORM = {
  name: '',
  email: '',
  password: '',
  phone: '',
  specialization: '',
  qualifications: '',
  experienceYears: '',
  consultationFee: '',
  bio: '',
  isAvailable: true,
};

export function AdminDoctorsPage() {
  const toast = useToast();
  const [doctors, setDoctors] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 10 });
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [togglingId, setTogglingId] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState(null);
  const [form, setForm] = useState(EMPTY_DOCTOR_FORM);
  const [timings, setTimings] = useState(DEFAULT_TIMINGS);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchDoctors = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 10 };
      if (search) params.search = search;
      if (statusFilter) params.isActive = statusFilter;
      const { data } = await api.get('/admin/doctors', { params });
      setDoctors(data.data || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0, limit: 10 });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load doctors.'));
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    fetchDoctors();
  }, [fetchDoctors]);

  const openAddModal = () => {
    setEditingDoc(null);
    setForm(EMPTY_DOCTOR_FORM);
    setTimings(DEFAULT_TIMINGS);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (doc) => {
    setEditingDoc(doc);
    setForm({
      name: doc.name || '',
      email: doc.email || '',
      password: '',
      phone: (doc.phone || '').replace(/\D/g, '').slice(-10),
      specialization: doc.specialization || '',
      qualifications: doc.qualifications || '',
      experienceYears: String(doc.experienceYears ?? ''),
      consultationFee: String(doc.consultationFee ?? ''),
      bio: doc.bio || '',
      isAvailable: doc.isAvailable ?? true,
    });
    setTimings({
      days: doc.timings?.days || DEFAULT_TIMINGS.days,
      start: doc.timings?.start || '10:00',
      end: doc.timings?.end || '17:00',
      slotMinutes: doc.timings?.slotMinutes ?? 30,
      breakStart: doc.timings?.breakStart || '',
      breakEnd: doc.timings?.breakEnd || '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!timings.days || timings.days.length === 0) {
      setFormError('Select at least one working day.');
      return;
    }

    const cleanTimings = {
      days: timings.days,
      start: timings.start,
      end: timings.end,
      slotMinutes: Number(timings.slotMinutes),
    };
    if (timings.breakStart && timings.breakEnd) {
      cleanTimings.breakStart = timings.breakStart;
      cleanTimings.breakEnd = timings.breakEnd;
    }

    setSaving(true);
    try {
      if (editingDoc) {
        await api.put(`/admin/doctors/${editingDoc.id}`, {
          name: form.name.trim(),
          phone: form.phone.trim(),
          specialization: form.specialization.trim(),
          qualifications: form.qualifications.trim(),
          experienceYears: Number(form.experienceYears),
          consultationFee: Number(form.consultationFee),
          bio: form.bio.trim(),
          isAvailable: Boolean(form.isAvailable),
          timings: cleanTimings,
        });
        toast.success('Doctor profile updated.');
      } else {
        await api.post('/admin/doctors', {
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          phone: form.phone.trim(),
          specialization: form.specialization.trim(),
          qualifications: form.qualifications.trim(),
          experienceYears: Number(form.experienceYears),
          consultationFee: Number(form.consultationFee),
          bio: form.bio.trim(),
          isAvailable: Boolean(form.isAvailable),
          timings: cleanTimings,
        });
        toast.success('Doctor onboarded.');
      }
      setModalOpen(false);
      fetchDoctors();
    } catch (err) {
      setFormError(getApiErrorMessage(err, 'Could not save doctor.'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (doc) => {
    setTogglingId(doc.id);
    try {
      await api.patch(`/admin/doctors/${doc.id}/status`, {
        isActive: !doc.isActive,
      });
      toast.success(
        doc.isActive ? `${doc.name} deactivated.` : `${doc.name} reactivated.`
      );
      fetchDoctors();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not update doctor status.'));
    } finally {
      setTogglingId('');
    }
  };

  const columns = [
    {
      key: 'name',
      header: 'Doctor',
      render: (row) => (
        <div>
          <p className="font-medium text-ink">{row.name}</p>
          <p className="font-mono text-xs text-muted">{row.email}</p>
        </div>
      ),
    },
    {
      key: 'specialization',
      header: 'Department',
      render: (row) => (
        <div>
          <p className="text-ink">{row.specialization}</p>
          <p className="text-xs text-muted">{row.qualifications}</p>
        </div>
      ),
    },
    {
      key: 'consultationFee',
      header: 'Fee',
      numeric: true,
      render: (row) => (
        <span className="font-mono">{formatINR(row.consultationFee)}</span>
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
          <h1 className="text-2xl font-medium text-ink">Doctors management</h1>
          <p className="mt-1 text-sm text-muted">
            Onboard doctors, configure OPD slot schedules, and manage active status.
          </p>
        </div>
        <Button onClick={openAddModal}>
          <Plus className="h-4 w-4" strokeWidth={1.5} />
          Add doctor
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
              placeholder="Search doctor name, email, specialization"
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

      <InlineError message={error} onRetry={fetchDoctors} />

      <Table
        columns={columns}
        data={doctors}
        loading={loading}
        emptyTitle="No doctors found"
        emptyDescription="Add a doctor or adjust your active filters."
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
        title={editingDoc ? `Edit ${editingDoc.name}` : 'Onboard new doctor'}
        maxWidthClass="max-w-2xl"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setModalOpen(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" form="admin-doctor-form" loading={saving}>
              {editingDoc ? 'Save changes' : 'Create doctor'}
            </Button>
          </>
        }
      >
        <form id="admin-doctor-form" onSubmit={handleSave} className="space-y-4">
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

          {!editingDoc ? (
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

          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Specialization"
              required
              value={form.specialization}
              onChange={(e) =>
                setForm((f) => ({ ...f, specialization: e.target.value }))
              }
            />
            <Input
              label="Qualifications"
              required
              value={form.qualifications}
              onChange={(e) =>
                setForm((f) => ({ ...f, qualifications: e.target.value }))
              }
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Experience (years)"
              type="number"
              min="0"
              required
              value={form.experienceYears}
              onChange={(e) =>
                setForm((f) => ({ ...f, experienceYears: e.target.value }))
              }
            />
            <Input
              label="Consultation fee (INR)"
              type="number"
              min="0"
              required
              value={form.consultationFee}
              onChange={(e) =>
                setForm((f) => ({ ...f, consultationFee: e.target.value }))
              }
            />
          </div>

          <Input
            label="Clinical bio (min 10 chars)"
            required
            minLength={10}
            value={form.bio}
            onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
          />

          <DoctorTimingsFields timings={timings} onChange={setTimings} />

          <label className="flex items-center gap-2 text-sm text-ink">
            <input
              type="checkbox"
              checked={form.isAvailable}
              onChange={(e) =>
                setForm((f) => ({ ...f, isAvailable: e.target.checked }))
              }
              className="h-4 w-4 rounded border-border text-primary"
            />
            Available for outpatient bookings
          </label>
        </form>
      </Modal>
    </section>
  );
}
