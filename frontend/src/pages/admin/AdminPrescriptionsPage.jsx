import { useCallback, useEffect, useState } from 'react';
import { Eye, Search } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/api.js';
import { formatINR, formatShortDate } from '../../lib/formatters.js';
import { Button } from '../../components/ui/Button.jsx';
import { InlineError } from '../../components/ui/InlineError.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { Pagination } from '../../components/ui/Pagination.jsx';
import { Table } from '../../components/ui/Table.jsx';

export function AdminPrescriptionsPage() {
  const [prescriptions, setPrescriptions] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 15 });
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedRx, setSelectedRx] = useState(null);

  const fetchPrescriptions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 15 };
      if (search) params.search = search;
      const { data } = await api.get('/prescriptions', { params });
      setPrescriptions(data.data || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0, limit: 15 });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load prescriptions.'));
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    fetchPrescriptions();
  }, [fetchPrescriptions]);

  const columns = [
    {
      key: 'prescriptionCode',
      header: 'Code',
      render: (row) => (
        <div>
          <p className="font-mono text-xs font-medium text-primary">
            {row.prescriptionCode}
          </p>
          <p className="text-xs text-muted">{formatShortDate(row.issuedAt)}</p>
        </div>
      ),
    },
    {
      key: 'patient',
      header: 'Patient',
      render: (row) => <span className="font-medium text-ink">{row.patient?.name}</span>,
    },
    {
      key: 'doctor',
      header: 'Doctor',
      render: (row) => (
        <div>
          <p className="text-ink">{row.doctor?.name}</p>
          <p className="text-xs text-muted">{row.doctor?.specialization}</p>
        </div>
      ),
    },
    {
      key: 'items',
      header: 'Medicines',
      render: (row) => (
        <span className="text-xs text-muted">
          {(row.items || []).map((i) => i.medicineName).join(', ')}
        </span>
      ),
    },
    {
      key: 'estimatedTotal',
      header: 'Est. total',
      numeric: true,
      render: (row) => (
        <span className="font-mono">{formatINR(row.estimatedTotal)}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <Button variant="secondary" size="sm" onClick={() => setSelectedRx(row)}>
          <Eye className="h-3.5 w-3.5" strokeWidth={1.5} />
          View
        </Button>
      ),
    },
  ];

  return (
    <section className="space-y-5 text-left">
      <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-medium text-ink">All prescriptions</h1>
          <p className="mt-1 text-sm text-muted">
            Search issued outpatient prescriptions across all doctors and patients.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSearch(searchInput.trim());
            setPage(1);
          }}
          className="flex items-center gap-2"
        >
          <div className="relative w-full sm:w-72">
            <Search
              className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted"
              strokeWidth={1.5}
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search doctor, patient, medicine"
              className="w-full rounded border border-border bg-surface py-1.5 pl-9 pr-3 text-sm text-ink placeholder:text-muted/70 focus:border-primary focus:outline-none"
            />
          </div>
          <Button type="submit" variant="secondary" size="sm">
            Search
          </Button>
        </form>
      </div>

      <InlineError message={error} onRetry={fetchPrescriptions} />

      <Table
        columns={columns}
        data={prescriptions}
        loading={loading}
        emptyTitle="No prescriptions found"
        emptyDescription="Issued prescriptions matching your search will appear here."
      />

      <Pagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        total={pagination.total}
        limit={pagination.limit}
        onPageChange={setPage}
      />

      <Modal
        open={Boolean(selectedRx)}
        onClose={() => setSelectedRx(null)}
        title={selectedRx?.prescriptionCode || 'Prescription'}
        subtitle={
          selectedRx
            ? `${selectedRx.doctor?.name} → ${selectedRx.patient?.name} · ${formatShortDate(
                selectedRx.issuedAt
              )}`
            : ''
        }
        maxWidthClass="max-w-xl"
      >
        {selectedRx ? (
          <div className="space-y-4 text-xs">
            <div className="divide-y divide-border rounded border border-border">
              {(selectedRx.items || []).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between px-3 py-2"
                >
                  <div>
                    <p className="font-medium text-ink">{item.medicineName}</p>
                    <p className="text-muted">
                      {item.dose} · {item.frequency} · {item.duration}
                    </p>
                  </div>
                  <span className="font-mono text-ink">
                    Qty {item.quantity} · {formatINR(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>
            {selectedRx.notes ? (
              <p className="rounded border border-border bg-bg/50 p-3 text-ink">
                <span className="font-medium">Advice:</span> {selectedRx.notes}
              </p>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </section>
  );
}
