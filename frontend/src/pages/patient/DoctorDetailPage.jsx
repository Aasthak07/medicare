import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { format } from 'date-fns';
import { ArrowLeft, CheckCircle2, Clock, Star } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/api.js';
import { formatINR, formatShortDate } from '../../lib/formatters.js';
import { useToast } from '../../context/ToastContext.jsx';
import { SlotCalendar } from '../../components/appointments/SlotCalendar.jsx';
import { Avatar } from '../../components/ui/Avatar.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { EmptyState } from '../../components/ui/EmptyState.jsx';
import { InlineError } from '../../components/ui/InlineError.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { CardSkeleton, Skeleton } from '../../components/ui/Skeleton.jsx';

export function DoctorDetailPage() {
  const { id } = useParams();
  const toast = useToast();

  const [doctor, setDoctor] = useState(null);
  const [loadingDoctor, setLoadingDoctor] = useState(true);
  const [doctorError, setDoctorError] = useState('');

  const [selectedDate, setSelectedDate] = useState(() =>
    format(new Date(), 'yyyy-MM-dd')
  );
  const [slots, setSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState('');
  const [bookingError, setBookingError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  const loadDoctor = useCallback(async () => {
    setLoadingDoctor(true);
    setDoctorError('');
    try {
      const { data } = await api.get(`/doctors/${id}`);
      setDoctor(data.doctor);
      if (data.doctor?.nextAvailableSlot?.date) {
        setSelectedDate(data.doctor.nextAvailableSlot.date);
      }
    } catch (err) {
      setDoctorError(getApiErrorMessage(err, 'Doctor profile could not be loaded.'));
    } finally {
      setLoadingDoctor(false);
    }
  }, [id]);

  useEffect(() => {
    loadDoctor();
  }, [loadDoctor]);

  const fetchSlots = useCallback(async () => {
    if (!id || !selectedDate) return;
    setLoadingSlots(true);
    setSelectedSlot('');
    try {
      const { data } = await api.get(`/doctors/${id}/slots`, {
        params: { date: selectedDate },
      });
      setSlots(data.slots || []);
    } catch (err) {
      setBookingError(getApiErrorMessage(err, 'Could not load time slots.'));
      setSlots([]);
    } finally {
      setLoadingSlots(false);
    }
  }, [id, selectedDate]);

  useEffect(() => {
    fetchSlots();
  }, [fetchSlots]);

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    setBookingError('');
    setReasonError('');

    if (!selectedSlot) {
      setBookingError('Please select an available time slot.');
      return;
    }

    if (reason.trim().length < 3) {
      setReasonError('Enter a brief reason for your visit (at least 3 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/appointments', {
        doctorId: id,
        appointmentDate: selectedDate,
        slotTime: selectedSlot,
        reason: reason.trim(),
      });
      setConfirmedBooking(data.appointment);
      toast.success('Appointment confirmed.');
      fetchSlots();
    } catch (err) {
      const message = getApiErrorMessage(err, 'Could not confirm booking.');
      setBookingError(message);
      if (err?.response?.status === 409) {
        fetchSlots();
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingDoctor) {
    return (
      <div className="space-y-4">
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }

  if (doctorError) {
    return <InlineError message={doctorError} onRetry={loadDoctor} />;
  }

  if (!doctor) return null;

  const timings = doctor.timings || {};

  return (
    <section className="space-y-6 text-left">
      <Link
        to="/patient/doctors"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
        Back to all doctors
      </Link>

      {/* Doctor header & bio */}
      <div className="rounded border border-border bg-surface p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <Avatar name={doctor.name} size="lg" />
            <div>
              <h1 className="text-2xl font-medium text-ink">{doctor.name}</h1>
              <p className="mt-0.5 text-sm font-medium text-primary">
                {doctor.specialization}
              </p>
              <p className="mt-1 text-xs text-muted">
                {doctor.qualifications} · {doctor.experienceYears} years experience
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-1 rounded border border-border bg-bg px-2.5 py-1 text-xs font-medium tabular-nums text-ink">
              <Star className="h-3.5 w-3.5 text-status-ochre" strokeWidth={1.5} />
              {Number(doctor.rating).toFixed(1)} ({doctor.reviews?.length || 0} reviews)
            </div>
            <div className="rounded border border-border bg-bg px-3 py-1 font-display text-base font-medium tabular-nums text-ink">
              {formatINR(doctor.consultationFee)}
            </div>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-ink">{doctor.bio}</p>

        <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-border pt-4 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-primary" strokeWidth={1.5} />
            Working days: {(timings.days || []).join(', ')}
          </span>
          <span className="font-mono">
            Hours: {timings.start}–{timings.end}
            {timings.breakStart
              ? ` (Break ${timings.breakStart}–${timings.breakEnd})`
              : ''}
          </span>
        </div>
      </div>

      {/* Confirmation Banner OR Booking Form */}
      {confirmedBooking ? (
        <div className="rounded border border-status-moss/35 bg-surface p-6">
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-status-moss"
              strokeWidth={1.5}
            />
            <div className="space-y-2">
              <h2 className="text-xl font-medium text-ink">
                Appointment confirmed
              </h2>
              <p className="text-sm text-muted">
                Your consultation with {doctor.name} is booked for{' '}
                <span className="font-medium text-ink">
                  {formatShortDate(confirmedBooking.appointmentDate)} at{' '}
                  {confirmedBooking.slotTime}
                </span>
                .
              </p>
              <p className="text-xs text-muted">
                Appointment ID:{' '}
                <code className="rounded border border-border bg-bg px-2 py-0.5 font-mono text-ink">
                  {confirmedBooking.id}
                </code>
              </p>
              <div className="flex flex-wrap gap-2.5 pt-2">
                <Link
                  to="/patient/appointments"
                  className="inline-flex items-center rounded border border-primary bg-primary px-4 py-2 text-sm font-medium text-surface"
                >
                  Go to My Appointments
                </Link>
                <Button
                  variant="secondary"
                  onClick={() => {
                    setConfirmedBooking(null);
                    setReason('');
                    setSelectedSlot('');
                  }}
                >
                  Book another slot
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleConfirmBooking}
          className="space-y-5 rounded border border-border bg-surface p-6"
        >
          <div className="border-b border-border pb-3">
            <h2 className="text-lg font-medium text-ink">Select date and slot</h2>
            <p className="mt-0.5 text-xs text-muted">
              Slots refresh live from the clinic schedule.
            </p>
          </div>

          <InlineError message={bookingError} />

          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <SlotCalendar
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
                workingDays={timings.days || []}
              />
            </div>

            <div className="space-y-4 lg:col-span-7">
              <p className="text-xs font-medium uppercase tracking-wide text-muted">
                Available times · {formatShortDate(selectedDate)}
              </p>

              {loadingSlots ? (
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {Array.from({ length: 8 }).map((_, idx) => (
                    <Skeleton key={idx} className="h-9 w-full" />
                  ))}
                </div>
              ) : slots.length === 0 ? (
                <EmptyState
                  title="No slots available on this day"
                  description="Pick another working day on the calendar to view open slots."
                />
              ) : (
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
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
                            ? 'border-primary bg-primary font-medium text-surface'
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

              <Input
                label="Reason for visit"
                placeholder="Briefly describe your symptoms or follow-up need"
                value={reason}
                error={reasonError}
                onChange={(e) => {
                  setReason(e.target.value);
                  if (reasonError) setReasonError('');
                }}
              />
            </div>
          </div>

          {/* Summary bar */}
          <div className="flex flex-col gap-3 rounded border border-border bg-bg/60 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-0.5 text-xs text-muted">
              <p className="font-medium text-ink">
                {doctor.name} · {formatShortDate(selectedDate)}{' '}
                {selectedSlot ? `at ${selectedSlot}` : '(pick a slot)'}
              </p>
              <p>
                Consultation fee:{' '}
                <span className="font-medium tabular-nums text-ink">
                  {formatINR(doctor.consultationFee)}
                </span>
              </p>
            </div>

            <Button
              type="submit"
              loading={submitting}
              disabled={!selectedSlot}
            >
              Confirm appointment
            </Button>
          </div>
        </form>
      )}

      {/* Patient reviews */}
      <div className="space-y-3">
        <h2 className="text-lg font-medium text-ink">Patient reviews</h2>
        {doctor.reviews && doctor.reviews.length > 0 ? (
          <div className="grid gap-3 md:grid-cols-2">
            {doctor.reviews.map((rev) => (
              <article
                key={rev.id}
                className="rounded border border-border bg-surface p-4"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-ink">
                    {rev.patientName}
                  </p>
                  <span className="inline-flex items-center gap-1 font-mono text-xs text-ink">
                    <Star
                      className="h-3.5 w-3.5 text-status-ochre"
                      strokeWidth={1.5}
                    />
                    {rev.rating}/5
                  </span>
                </div>
                {rev.comment ? (
                  <p className="mt-2 text-sm text-muted">{rev.comment}</p>
                ) : null}
                <p className="mt-2 text-[11px] text-muted">
                  {formatShortDate(rev.createdAt)}
                </p>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No patient reviews yet"
            description="Reviews from completed consultations will appear here."
          />
        )}
      </div>
    </section>
  );
}
