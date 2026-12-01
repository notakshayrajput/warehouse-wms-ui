// Small display helpers. API timestamps are ISO-8601 UTC; we show them in the browser's local time.

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleString();
}

export function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
}

// API dates are UTC calendar days ("2026-11-30"); format them in UTC so they never shift a day.
function utcDay(isoDate: string): Date {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

/** "2026-11-30" -> "Mon 30 Nov" (order follows the browser locale). */
export function formatDay(isoDate: string): string {
  return utcDay(isoDate).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
}

/** "2026-11-30" -> "Mon": compact label for narrow screens (7 consecutive days never repeat a weekday). */
export function formatWeekday(isoDate: string): string {
  return utcDay(isoDate).toLocaleDateString(undefined, { weekday: 'short', timeZone: 'UTC' });
}
