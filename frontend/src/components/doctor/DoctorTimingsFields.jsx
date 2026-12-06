import { Input } from '../ui/Input.jsx';

const WEEK_DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

export function DoctorTimingsFields({ timings, onChange, error = '' }) {
  const days = timings?.days || [];

  const toggleDay = (day) => {
    const nextDays = days.includes(day)
      ? days.filter((d) => d !== day)
      : [...days, day];
    onChange({ ...timings, days: nextDays });
  };

  return (
    <div className="space-y-3 rounded border border-border bg-bg/40 p-4 text-left">
      <p className="text-xs font-medium uppercase tracking-wide text-muted">
        OPD schedule &amp; slot timings
      </p>

      <div>
        <span className="mb-1.5 block text-xs font-medium text-ink">Working days</span>
        <div className="flex flex-wrap gap-1.5">
          {WEEK_DAYS.map((day) => {
            const active = days.includes(day);
            return (
              <button
                key={day}
                type="button"
                onClick={() => toggleDay(day)}
                className={`rounded border px-2.5 py-1 font-mono text-xs transition-colors ${
                  active
                    ? 'border-primary bg-primary text-surface'
                    : 'border-border bg-surface text-muted hover:text-ink'
                }`}
              >
                {day}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Input
          label="Start time"
          type="time"
          value={timings?.start || '10:00'}
          onChange={(e) => onChange({ ...timings, start: e.target.value })}
        />
        <Input
          label="End time"
          type="time"
          value={timings?.end || '17:00'}
          onChange={(e) => onChange({ ...timings, end: e.target.value })}
        />
        <Input
          label="Slot duration (min)"
          type="number"
          min="10"
          max="120"
          value={timings?.slotMinutes ?? 30}
          onChange={(e) =>
            onChange({ ...timings, slotMinutes: Number(e.target.value) || 30 })
          }
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          label="Break start (optional)"
          type="time"
          value={timings?.breakStart || ''}
          onChange={(e) => onChange({ ...timings, breakStart: e.target.value })}
        />
        <Input
          label="Break end (optional)"
          type="time"
          value={timings?.breakEnd || ''}
          onChange={(e) => onChange({ ...timings, breakEnd: e.target.value })}
        />
      </div>

      {error ? (
        <p role="alert" className="text-xs text-status-brick">
          {error}
        </p>
      ) : null}
    </div>
  );
}
