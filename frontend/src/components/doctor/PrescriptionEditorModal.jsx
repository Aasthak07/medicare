import { useCallback, useEffect, useState } from 'react';
import { format } from 'date-fns';
import { Plus, Search, Trash2 } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/api.js';
import { formatINR } from '../../lib/formatters.js';
import { useToast } from '../../context/ToastContext.jsx';
import { Badge } from '../ui/Badge.jsx';
import { Button } from '../ui/Button.jsx';
import { InlineError } from '../ui/InlineError.jsx';
import { Input } from '../ui/Input.jsx';
import { Modal } from '../ui/Modal.jsx';
import { Select } from '../ui/Select.jsx';

const EMPTY_ITEM = {
  medicineId: '',
  medicineName: '',
  dose: '',
  frequency: '',
  duration: '',
  quantity: 1,
};

export function PrescriptionEditorModal({
  open,
  onClose,
  appointment = null,
  existingPrescription = null,
  onSaved,
}) {
  const toast = useToast();
  const todayYMD = format(new Date(), 'yyyy-MM-dd');

  const [notes, setNotes] = useState('');
  const [items, setItems] = useState([{ ...EMPTY_ITEM }]);
  const [medSearch, setMedSearch] = useState('');
  const [medResults, setMedResults] = useState([]);
  const [searchingMeds, setSearchingMeds] = useState(false);

  const [labTests, setLabTests] = useState([]);
  const [orderLabEnabled, setOrderLabEnabled] = useState(false);
  const [selectedLabTestId, setSelectedLabTestId] = useState('');
  const [labBookingDate, setLabBookingDate] = useState(todayYMD);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const searchMedicines = useCallback(async (queryText) => {
    setSearchingMeds(true);
    try {
      const params = { limit: 25 };
      if (queryText.trim()) params.search = queryText.trim();
      const { data } = await api.get('/medicines', { params });
      setMedResults(data.data || []);
    } catch {
      setMedResults([]);
    } finally {
      setSearchingMeds(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setError('');
    setOrderLabEnabled(false);
    setSelectedLabTestId('');
    setLabBookingDate(todayYMD);
    setMedSearch('');
    searchMedicines('');

    api
      .get('/lab-tests', { params: { limit: 100 } })
      .then((res) => setLabTests(res.data.data || []))
      .catch(() => setLabTests([]));

    if (existingPrescription) {
      setNotes(existingPrescription.notes || '');
      setItems(
        (existingPrescription.items || []).map((i) => ({
          medicineId: i.medicineId,
          medicineName: i.medicineName,
          dose: i.dose,
          frequency: i.frequency,
          duration: i.duration,
          quantity: i.quantity,
        }))
      );
    } else {
      setNotes('');
      setItems([{ ...EMPTY_ITEM }]);
    }
  }, [open, existingPrescription, todayYMD, searchMedicines]);

  const handlePickMedicine = (med) => {
    setItems((prev) => {
      const emptyIdx = prev.findIndex((i) => !i.medicineId);
      if (emptyIdx >= 0) {
        return prev.map((row, idx) =>
          idx === emptyIdx
            ? { ...row, medicineId: med.id, medicineName: med.name }
            : row
        );
      }
      if (prev.some((i) => i.medicineId === med.id)) {
        return prev;
      }
      return [
        ...prev,
        { ...EMPTY_ITEM, medicineId: med.id, medicineName: med.name },
      ];
    });
  };

  const updateRow = (idx, field, value) => {
    setItems((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row))
    );
  };

  const removeRow = (idx) => {
    setItems((prev) => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== idx)));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const validItems = items
      .filter((i) => i.medicineId)
      .map((i) => ({
        medicineId: i.medicineId,
        dose: i.dose.trim(),
        frequency: i.frequency.trim(),
        duration: i.duration.trim(),
        quantity: Number(i.quantity),
      }));

    if (validItems.length === 0) {
      setError('Select at least one medicine from the master catalog.');
      return;
    }

    for (const item of validItems) {
      if (!item.dose || !item.frequency || !item.duration || item.quantity < 1) {
        setError('Fill in dose, frequency, duration, and quantity (>= 1) for every medicine.');
        return;
      }
    }

    if (orderLabEnabled && !selectedLabTestId) {
      setError('Select a lab test to order, or uncheck "Order lab test".');
      return;
    }

    setSaving(true);
    try {
      let savedRx;
      if (existingPrescription) {
        const { data } = await api.put(`/prescriptions/${existingPrescription.id}`, {
          notes: notes.trim(),
          items: validItems,
        });
        savedRx = data.prescription;
      } else {
        const { data } = await api.post('/prescriptions', {
          appointmentId: appointment.id,
          notes: notes.trim() || undefined,
          items: validItems,
        });
        savedRx = data.prescription;
      }

      if (orderLabEnabled && selectedLabTestId && savedRx?.id) {
        await api.post('/lab-bookings', {
          labTestId: selectedLabTestId,
          bookingDate: labBookingDate,
          prescriptionId: savedRx.id,
        });
        toast.success('Prescription saved and lab test ordered.');
      } else {
        toast.success(
          existingPrescription ? 'Prescription updated.' : 'Prescription issued.'
        );
      }

      onSaved?.(savedRx);
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not save prescription.'));
    } finally {
      setSaving(false);
    }
  };

  const patientName =
    existingPrescription?.patient?.name || appointment?.patient?.name || '';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={existingPrescription ? 'Edit prescription' : 'Issue prescription'}
      subtitle={patientName ? `Patient: ${patientName}` : ''}
      maxWidthClass="max-w-3xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="prescription-editor-form" loading={saving}>
            {existingPrescription ? 'Save prescription' : 'Issue prescription'}
          </Button>
        </>
      }
    >
      <form id="prescription-editor-form" onSubmit={handleSubmit} className="space-y-5">
        <InlineError message={error} />

        {/* Master medicine search */}
        <div className="space-y-2 rounded border border-border bg-bg/40 p-3.5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs font-medium uppercase tracking-wide text-muted">
              Search medicine master catalog
            </p>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-muted"
                  strokeWidth={1.5}
                />
                <input
                  type="search"
                  value={medSearch}
                  onChange={(e) => {
                    setMedSearch(e.target.value);
                    searchMedicines(e.target.value);
                  }}
                  placeholder="Type medicine name..."
                  className="w-56 rounded border border-border bg-surface py-1.5 pl-8 pr-2.5 text-xs text-ink focus:border-primary focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto pt-1">
            {searchingMeds ? (
              <span className="text-xs text-muted">Searching catalog...</span>
            ) : medResults.length === 0 ? (
              <span className="text-xs text-muted">No matching medicines found.</span>
            ) : (
              medResults.map((med) => (
                <button
                  key={med.id}
                  type="button"
                  onClick={() => handlePickMedicine(med)}
                  className="inline-flex items-center gap-1.5 rounded border border-border bg-surface px-2.5 py-1 text-xs text-ink hover:border-primary"
                >
                  <Plus className="h-3 w-3 text-primary" strokeWidth={1.5} />
                  <span>{med.name}</span>
                  <span className="font-mono text-[11px] text-muted">
                    ({med.stock})
                  </span>
                  {med.expired ? <Badge status="EXPIRED" /> : null}
                </button>
              ))
            )}
          </div>
        </div>

        {/* Medicine rows */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wide text-muted">
              Prescribed medicines
            </p>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setItems((prev) => [...prev, { ...EMPTY_ITEM }])}
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
              Add blank row
            </Button>
          </div>

          {items.map((row, idx) => (
            <div
              key={idx}
              className="grid gap-2.5 rounded border border-border bg-surface p-3 sm:grid-cols-12"
            >
              <div className="sm:col-span-4">
                <Select
                  label="Medicine"
                  placeholder="Select from catalog"
                  value={row.medicineId}
                  onChange={(e) => {
                    const chosen = medResults.find((m) => m.id === e.target.value);
                    updateRow(idx, 'medicineId', e.target.value);
                    if (chosen) updateRow(idx, 'medicineName', chosen.name);
                  }}
                  options={[
                    ...(row.medicineId &&
                    !medResults.some((m) => m.id === row.medicineId)
                      ? [{ value: row.medicineId, label: row.medicineName || row.medicineId }]
                      : []),
                    ...medResults.map((m) => ({
                      value: m.id,
                      label: `${m.name} (stock: ${m.stock})`,
                    })),
                  ]}
                />
              </div>

              <div className="sm:col-span-2">
                <Input
                  label="Dose"
                  placeholder="500 mg"
                  value={row.dose}
                  onChange={(e) => updateRow(idx, 'dose', e.target.value)}
                />
              </div>

              <div className="sm:col-span-2">
                <Input
                  label="Frequency"
                  placeholder="1-0-1"
                  value={row.frequency}
                  onChange={(e) => updateRow(idx, 'frequency', e.target.value)}
                />
              </div>

              <div className="sm:col-span-2">
                <Input
                  label="Duration"
                  placeholder="5 days"
                  value={row.duration}
                  onChange={(e) => updateRow(idx, 'duration', e.target.value)}
                />
              </div>

              <div className="flex items-end gap-1.5 sm:col-span-2">
                <Input
                  label="Qty"
                  type="number"
                  min="1"
                  max="1000"
                  value={row.quantity}
                  onChange={(e) => updateRow(idx, 'quantity', e.target.value)}
                />
                {items.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => removeRow(idx)}
                    className="mb-1 rounded border border-border p-2 text-muted hover:text-status-brick"
                    aria-label="Remove medicine row"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </button>
                ) : null}
              </div>
            </div>
          ))}
        </div>

        {/* Advice / Notes */}
        <div>
          <label className="mb-1.5 block text-xs font-medium text-ink">
            Clinical advice &amp; instructions
          </label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Rest, hydration, follow-up instructions, dietary guidance..."
            className="w-full rounded border border-border bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted/70 focus:border-primary focus:outline-none"
          />
        </div>

        {/* Optional Order Lab Test */}
        <div className="space-y-3 rounded border border-border bg-bg/40 p-3.5">
          <label className="flex items-center gap-2 text-sm font-medium text-ink">
            <input
              type="checkbox"
              checked={orderLabEnabled}
              onChange={(e) => setOrderLabEnabled(e.target.checked)}
              className="h-4 w-4 rounded border-border text-primary"
            />
            Order diagnostic lab test with this prescription
          </label>

          {orderLabEnabled ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <Select
                label="Lab test"
                placeholder="Choose diagnostic test"
                value={selectedLabTestId}
                onChange={(e) => setSelectedLabTestId(e.target.value)}
                options={labTests.map((t) => ({
                  value: t.id,
                  label: `${t.name} (${formatINR(t.price)})`,
                }))}
              />
              <Input
                label="Recommended collection date"
                type="date"
                min={todayYMD}
                value={labBookingDate}
                onChange={(e) => setLabBookingDate(e.target.value)}
              />
            </div>
          ) : null}
        </div>
      </form>
    </Modal>
  );
}
