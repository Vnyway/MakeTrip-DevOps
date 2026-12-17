/**
 * Format a date value as "05 May 26".
 * Accepts ISO strings, Date objects, or any value parseable by `new Date()`.
 */
export function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: '2-digit' });
}

/**
 * Format a time string "HH:MM:SS" or "HH:MM" as "HH:MM".
 */
export function formatTime(value) {
  if (!value) return '—';
  return String(value).slice(0, 5);
}

/** Extract YYYY-MM-DD from an ISO string, Date, or date-only value. */
export function toDateOnly(value) {
  if (!value) return null;
  return String(value).slice(0, 10);
}

/** Whole days between two dates (e.g. hotel nights between check-in and check-out). */
export function daysBetween(startDate, endDate) {
  const startStr = toDateOnly(startDate);
  const endStr = toDateOnly(endDate);
  if (!startStr || !endStr) return 0;

  const start = new Date(`${startStr}T00:00:00`);
  const end = new Date(`${endStr}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;

  const diff = Math.round((end.getTime() - start.getTime()) / 86400000);
  return diff > 0 ? diff : 0;
}
