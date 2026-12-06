import { useCallback, useEffect, useMemo, useState } from 'react';
import { FlaskConical, Search } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/api.js';
import { formatShortDate } from '../../lib/formatters.js';
import { OrderLabTestModal } from '../../components/doctor/OrderLabTestModal.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { InlineError } from '../../components/ui/InlineError.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { Table } from '../../components/ui/Table.jsx';

export function DoctorPatientsPage() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const [selectedPatient, setSelectedPatient] = useState(null);
  const [labTargetPatient, setLabTargetPatient] = useState(null);

  const fetchDoctorPatients = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const collected = [];
      let page = 1;
      let totalPages = 1;
      do {
        const { data } = await api.get('/appointments', {
          params: { timeframe: 'all', page, limit: 100 },
        });
        collected.push(...(data.data || []));
        totalPages = data.pagination?.totalPages || 1;
        page += 1;
      } while (page <= totalPages && page <= 5);
      setAppointments(collected);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load your patients.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDoctorPatients();
  }, [fetchDoctorPatients]);

  const patients = useMemo(() => {
    const map = new Map();
    for (const appt of appointments) {
      if (!appt.patient) continue;
      const existing = map.get(appt.patient.id);
      if (!existing) {
        map.set(appt.patient.id, {
          ...appt.patient,
          visitCount: 1,
          lastVisitDate: appt.appointmentDate,
          lastReason: appt.reason,
          visits: [appt],
        });
      } else {
        existing.visitCount += 1;
        existing.visits.push(appt);
        if (appt.appointmentDate > existing.lastVisitDate) {
          existing.lastVisitDate = appt.appointmentDate;
          existing.lastReason = appt.reason;
        }
      }
    }
    const list = Array.from(map.values()).sort((a, b) =>
      b.lastVisitDate.localeCompare(a.lastVisitDate)
    );
    const term = search.trim().toLowerCase();
    if (!term) return list;
    return list.filter(
      (p) =>
        p.name?.toLowerCase().includes(term) ||
        p.phone?.toLowerCase().includes(term) ||
        p.bloodGroup?.toLowerCase().includes(term) ||
        p.allergies?.toLowerCase().includes(term)
    );
  }, [appointments, search]);

  const columns = [
    {
      key: 'name',
      header: 'Patient',
      render: (row) => (
        <div>
          <p className="font-medium text-ink">{row.name}</p>
          <p className="text-xs text-muted">
            {[
              row.age ? `${row.age} yrs` : null,
              row.gender,
              row.phone,
            ]
              .filter(Boolean)
              .join(' · ') || '—'}
          </p>
        </div>
      ),
    },
    {
      key: 'bloodGroup',
      header: 'Blood / Allergies',
      render: (row) => (
        <div className="text-xs">
          <p className="font-mono text-ink">{row.bloodGroup || '—'}</p>
          {row.allergies ? (
            <p className="text-accent">Allergy: {row.allergies}</p>
          ) : null}
        </div>
      ),
    },
    {
      key: 'visitCount',
      header: 'Visits',
      numeric: true,
      render: (row) => <span className="font-mono">{row.visitCount}</span>,
    },
    {
      key: 'lastVisitDate',
      header: 'Last visit',
      render: (row) => (
        <div className="text-xs">
          <p className="font-mono text-ink">{formatShortDate(row.lastVisitDate)}</p>
          <p className="max-w-xs truncate text-muted">{row.lastReason}</p>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="flex justify-end gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setSelectedPatient(row)}
          >
            History
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setLabTargetPatient(row)}
          >
            <FlaskConical className="h-3.5 w-3.5" strokeWidth={1.5} />
            Order lab
          </Button>
        </div>
      ),
    },
  ];

  return (
    <section className="space-y-5 text-left">
      <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-medium text-ink">My patients</h1>
          <p className="mt-1 text-sm text-muted">
            Patients you have consulted, with clinical allergies, visit counts, and lab
            ordering.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted"
            strokeWidth={1.5}
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter patients by name, blood, allergy"
            className="w-full rounded border border-border bg-surface py-1.5 pl-9 pr-3 text-sm text-ink placeholder:text-muted/70 focus:border-primary focus:outline-none"
          />
        </div>
      </div>

      <InlineError message={error} onRetry={fetchDoctorPatients} />

      <Table
        columns={columns}
        data={patients}
        loading={loading}
        emptyTitle="No patients recorded yet"
        emptyDescription="Patients who book consultations with you will appear here."
      />

      <Modal
        open={Boolean(selectedPatient)}
        onClose={() => setSelectedPatient(null)}
        title={selectedPatient?.name || 'Patient history'}
        subtitle={
          selectedPatient
            ? `${selectedPatient.visitCount} consultation(s) · ${
                selectedPatient.bloodGroup || 'Blood group unset'
              }`
            : ''
        }
        maxWidthClass="max-w-xl"
      >
        {selectedPatient ? (
          <div className="space-y-4">
            {selectedPatient.allergies ? (
              <div className="rounded border border-accent/30 bg-status-brick-bg px-3 py-2 text-xs text-accent">
                Known allergies: {selectedPatient.allergies}
              </div>
            ) : null}
            <div className="divide-y divide-border rounded border border-border">
              {selectedPatient.visits.map((v) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-mono text-ink">
                      {formatShortDate(v.appointmentDate)} · {v.slotTime}
                    </p>
                    <p className="mt-0.5 text-muted">{v.reason}</p>
                  </div>
                  <Badge status={v.status} />
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </Modal>

      <OrderLabTestModal
        open={Boolean(labTargetPatient)}
        onClose={() => setLabTargetPatient(null)}
        patientId={labTargetPatient?.id}
        patientName={labTargetPatient?.name}
      />
    </section>
  );
}
