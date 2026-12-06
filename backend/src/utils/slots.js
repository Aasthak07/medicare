const DAY_CODES = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

export function formatDateYMD(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDaysYMD(ymd, offsetDays) {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + offsetDays));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(
    dt.getUTCDate()
  ).padStart(2, '0')}`;
}

export function parseDateYMDToUTCDate(ymd) {
  if (typeof ymd !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(ymd)) {
    return null;
  }
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return dt;
}

export function dbDateToYMD(dbDate) {
  const d = new Date(dbDate);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(
    d.getUTCDate()
  ).padStart(2, '0')}`;
}

export function parseTimeHHMMToUTC(hhmm) {
  if (typeof hhmm !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(hhmm)) {
    return null;
  }
  const [h, m] = hhmm.split(':').map(Number);
  return new Date(Date.UTC(1970, 0, 1, h, m, 0));
}

export function dbTimeToHHMM(dbTime) {
  const d = new Date(dbTime);
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(
    d.getUTCMinutes()
  ).padStart(2, '0')}`;
}

function hhmmToMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function minutesToHHMM(totalMinutes) {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function getDayCodeFromYMD(ymd) {
  const dt = parseDateYMDToUTCDate(ymd);
  if (!dt) return null;
  return DAY_CODES[dt.getUTCDay()];
}

/**
 * Generates candidate slot times ("HH:MM") from a doctor's timings JSON for dateYMD.
 * Excludes break windows, weekly off days, past dates, and already-elapsed times today.
 */
export function generateCandidateSlotTimes(timings, dateYMD, now = new Date()) {
  if (!timings || typeof timings !== 'object') return [];

  const todayYMD = formatDateYMD(now);
  if (dateYMD < todayYMD) return [];

  const dayCode = getDayCodeFromYMD(dateYMD);
  if (!dayCode || !Array.isArray(timings.days) || !timings.days.includes(dayCode)) {
    return [];
  }

  const slotMinutes = Number(timings.slotMinutes) || 30;
  if (!timings.start || !timings.end || slotMinutes <= 0) return [];

  const startMins = hhmmToMinutes(timings.start);
  const endMins = hhmmToMinutes(timings.end);
  const breakStartMins = timings.breakStart ? hhmmToMinutes(timings.breakStart) : null;
  const breakEndMins = timings.breakEnd ? hhmmToMinutes(timings.breakEnd) : null;

  const isToday = dateYMD === todayYMD;
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const slots = [];
  for (let t = startMins; t + slotMinutes <= endMins; t += slotMinutes) {
    // Skip slots overlapping the doctor's break window
    if (
      breakStartMins !== null &&
      breakEndMins !== null &&
      t < breakEndMins &&
      t + slotMinutes > breakStartMins
    ) {
      continue;
    }

    if (isToday && t <= currentMinutes) {
      continue;
    }

    slots.push(minutesToHHMM(t));
  }

  return slots;
}
