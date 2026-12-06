import { useCallback, useEffect, useState } from 'react';
import { format } from 'date-fns';
import { api, getApiErrorMessage } from '../../lib/api.js';
import { formatShortDate } from '../../lib/formatters.js';
import { useToast } from '../../context/ToastContext.jsx';
import { Button } from '../ui/Button.jsx';
import { EmptyState } from '../ui/EmptyState.jsx';
import { InlineError } from '../ui/InlineError.jsx';
import { Modal } from '../ui/Modal.jsx';
import { Skeleton } from '../ui/Skeleton.jsx';
import { SlotCalendar } from './SlotCalendar.jsx';

export function RescheduleModal({ appointment, open, onClose, onRescheduled }) {
  const toast = useToast();
  const [doctorTimings, setDoctorTimings] = useState(null);
  const [selectedDate, setSelectedDate] = useState(() =>
    format(new Date(), 'yyyy-MM-dd')
  );
  const [slots, setSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !appointment?.doctor?.id) return;
    setError('');
    setSelectedSlot('');
    setSelectedDate(
      appointment.appointmentDate || format(new Date(), 'yyyy-MM-dd')
    );

    api
      .get(`/doctors/${appointment.doctor.id}`)
      .then((res) => {
        setDoctorTimings(res.data.doctor?.timings || null);
      })
      .catch(() => {
        setDoctorTimings(null);
      });
  }, [open, appointment]);

  const fetchSlots = useCallback(async () => {
    if (!open || !appointment?.doctor?.id || !selectedDate) return;
    setLoadingSlots(true);
    setError('');
    try {
      const { data } = await api.get(
        `/doctors/${appointment.doctor.id}/slots`,
        { params: { date: selectedDate } }
      );
      setSlots(data.slots || []);
      setSelectedSlot('');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not fetch available slots.'));
      setSlots([]);
    } finally {
      setLoadingSlots(false);
    }
  }, [open, appointment, selectedDate]);

  useEffect(() => {
    fetchSlots();
  }, [fetchSlots]);

  const handleConfirm = async () => {
    if (!selectedSlot) return;
    setSubmitting(true);
    setError('');
    try {
      const { data } = await api.patch(
        `/appointments/${appointment.id}/reschedule`,
        {
          appointmentDate: selectedDate,
          slotTime: selectedSlot,
        }
      );
      toast.success('Appointment rescheduled.');
      onRescheduled?.(data.appointment);
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not reschedule appointment.'));
      if (err?.response?.status === 409) {
        fetchSlots();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Reschedule appointment"
      subtitle={
        appointment
          ? `${appointment.doctor?.name} · Currently ${formatShortDate(
              appointment.appointmentDate
            )} at ${appointment.slotTime}`
          : ''
      }
      maxWidthClass="max-w-2xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Keep existing slot
          </Button>
          <Button
            onClick={handleConfirm}
            loading={submitting}
            disabled={!selectedSlot}
          >
            Confirm new slot
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <InlineError message={error} />

        <div className="grid gap-4 sm:grid-cols-2">
          <SlotCalendar
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            workingDays={doctorTimings?.days || []}
          />

          <div className="space-y-3">
            <p className="text-xs font-medium uppercase tracking-wide text-muted">
              Slots for {formatShortDate(selectedDate)}
            </p>

            {loadingSlots ? (
              <div className="grid grid-cols-3 gap-2">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="h-9 w-full" />
                ))}
              </div>
            ) : slots.length === 0 ? (
              <EmptyState
                title="No slots on this date"
                description="Pick another working day on the calendar."
              />
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {slots.map((slot) => {
                  const active = selectedSlot === slot.time;
                  return (
                    <button
                      key={slot.time}
                      type="button"
                      disabled={!slot.available}
                      onClick={() => setSelectedSlot(slot.time)}
                      className={`rounded border px-2 py-2 font-mono text-xs tabular-nums transition-colors ${
                        active
                          ? 'border-primary bg-primary text-surface'
                          : slot.available
                          ? 'border-border bg-surface text-ink hover:border-primary'
                          : 'cursor-not-allowed border-border bg-bg text-muted/45 line-through'
                      }`}
                    >
                      {slot.time}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
