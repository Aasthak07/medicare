import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { api, getApiErrorMessage } from '../../lib/api.js';
import { formatINR } from '../../lib/formatters.js';
import { useToast } from '../../context/ToastContext.jsx';
import { Button } from '../ui/Button.jsx';
import { InlineError } from '../ui/InlineError.jsx';
import { Input } from '../ui/Input.jsx';
import { Modal } from '../ui/Modal.jsx';
import { Select } from '../ui/Select.jsx';

export function OrderLabTestModal({
  open,
  onClose,
  patientId = null,
  prescriptionId = null,
  patientName = '',
  onOrdered,
}) {
  const toast = useToast();
  const todayYMD = format(new Date(), 'yyyy-MM-dd');

  const [labTests, setLabTests] = useState([]);
  const [labTestId, setLabTestId] = useState('');
  const [bookingDate, setBookingDate] = useState(todayYMD);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setLabTestId('');
    setBookingDate(todayYMD);
    api
      .get('/lab-tests', { params: { limit: 100 } })
      .then((res) => setLabTests(res.data.data || []))
      .catch(() => setLabTests([]));
  }, [open, todayYMD]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!labTestId) {
      setError('Select a diagnostic lab test.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const payload = {
        labTestId,
        bookingDate,
        ...(prescriptionId ? { prescriptionId } : { patientId }),
      };
      const { data } = await api.post('/lab-bookings', payload);
      toast.success(`Lab test ordered (${data.booking.bookingCode}).`);
      onOrdered?.(data.booking);
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not order lab test.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Order diagnostic lab test"
      subtitle={patientName ? `Patient: ${patientName}` : ''}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="doctor-order-lab-form" loading={submitting}>
            Order lab test
          </Button>
        </>
      }
    >
      <form id="doctor-order-lab-form" onSubmit={handleSubmit} className="space-y-4">
        <InlineError message={error} />
        <Select
          label="Diagnostic test"
          placeholder="Select lab test"
          value={labTestId}
          onChange={(e) => setLabTestId(e.target.value)}
          options={labTests.map((t) => ({
            value: t.id,
            label: `${t.name} — ${formatINR(t.price)} (${t.turnaroundHours}h)`,
          }))}
        />
        <Input
          label="Scheduled date"
          type="date"
          min={todayYMD}
          value={bookingDate}
          onChange={(e) => setBookingDate(e.target.value)}
          required
        />
      </form>
    </Modal>
  );
}
