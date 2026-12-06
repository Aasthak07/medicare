import { format, isValid, parseISO } from 'date-fns';

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatINR(amount) {
  const value = Number(amount);
  if (!Number.isFinite(value)) return inrFormatter.format(0);
  return inrFormatter.format(value);
}

/**
 * Formats an ISO string or Date object like "Sat, 5 Dec".
 */
export function formatShortDate(input) {
  if (!input) return '—';
  const date = typeof input === 'string' ? parseISO(input) : new Date(input);
  if (!isValid(date)) return '—';
  return format(date, 'EEE, d MMM');
}

export function formatClockTime(input) {
  if (!input) return '—';
  const date = typeof input === 'string' ? parseISO(input) : new Date(input);
  if (!isValid(date)) return '—';
  return format(date, 'HH:mm:ss');
}
