import { useMemo, useState } from 'react';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  format,
  getDay,
  startOfMonth,
  subMonths,
} from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const DAY_CODES = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const WEEK_HEADERS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function SlotCalendar({ selectedDate, onSelectDate, workingDays = [] }) {
  const todayYMD = useMemo(() => format(new Date(), 'yyyy-MM-dd'), []);
  const initialMonth = useMemo(() => {
    if (selectedDate) {
      const [y, m] = selectedDate.split('-').map(Number);
      return startOfMonth(new Date(y, m - 1, 1));
    }
    return startOfMonth(new Date());
  }, [selectedDate]);

  const [viewMonth, setViewMonth] = useState(initialMonth);

  const days = useMemo(() => {
    const start = startOfMonth(viewMonth);
    const end = endOfMonth(viewMonth);
    return eachDayOfInterval({ start, end });
  }, [viewMonth]);

  const leadingBlanks = getDay(startOfMonth(viewMonth));
  const currentMonthStart = startOfMonth(new Date());
  const canGoPrev = viewMonth > currentMonthStart;

  return (
    <div className="rounded border border-border bg-surface p-3.5 text-left">
      <div className="flex items-center justify-between pb-3">
        <span className="text-sm font-medium text-ink">
          {format(viewMonth, 'MMMM yyyy')}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={!canGoPrev}
            onClick={() => setViewMonth((m) => subMonths(m, 1))}
            className="rounded border border-border p-1 text-muted hover:text-ink disabled:opacity-40"
            aria-label="Previous month"
          >
            <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={() => setViewMonth((m) => addMonths(m, 1))}
            className="rounded border border-border p-1 text-muted hover:text-ink"
            aria-label="Next month"
          >
            <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-muted">
        {WEEK_HEADERS.map((d) => (
          <div key={d} className="py-1">
            {d}
          </div>
        ))}
      </div>

      <div className="mt-1 grid grid-cols-7 gap-1">
        {Array.from({ length: leadingBlanks }).map((_, idx) => (
          <div key={`blank-${idx}`} className="h-8" />
        ))}

        {days.map((dateObj) => {
          const ymd = format(dateObj, 'yyyy-MM-dd');
          const dayCode = DAY_CODES[getDay(dateObj)];
          const isPast = ymd < todayYMD;
          const isOffDay =
            Array.isArray(workingDays) &&
            workingDays.length > 0 &&
            !workingDays.includes(dayCode);
          const disabled = isPast || isOffDay;
          const isSelected = ymd === selectedDate;
          const isToday = ymd === todayYMD;

          return (
            <button
              key={ymd}
              type="button"
              disabled={disabled}
              onClick={() => onSelectDate(ymd)}
              title={isOffDay ? 'Doctor off day' : isPast ? 'Past date' : ymd}
              className={`h-8 rounded border text-xs tabular-nums transition-colors ${
                isSelected
                  ? 'border-primary bg-primary font-medium text-surface'
                  : disabled
                  ? 'cursor-not-allowed border-transparent bg-bg/50 text-muted/45 line-through'
                  : isToday
                  ? 'border-primary/40 bg-bg font-medium text-primary hover:border-primary'
                  : 'border-border bg-surface text-ink hover:border-primary'
              }`}
            >
              {format(dateObj, 'd')}
            </button>
          );
        })}
      </div>

      <p className="mt-2.5 text-[11px] text-muted">
        Past dates and the doctor’s scheduled off days are disabled.
      </p>
    </div>
  );
}
