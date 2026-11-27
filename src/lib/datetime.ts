/**
 * Display formatting for demo order timestamps.
 *
 * The owner's city is Volgograd time, so dates are rendered in that zone
 * regardless of the visitor's own timezone. Values are ISO strings.
 */

export const DEMO_TIME_ZONE = 'Europe/Volgograd';

const dateTimeFormatter = new Intl.DateTimeFormat('ru-RU', {
  timeZone: DEMO_TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

/** `2026-11-27T19:11:00Z` → `27.11.2026, 22:11` in Volgograd time. */
export function formatDateTime(iso: string): string {
  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) {
    return iso;
  }

  return dateTimeFormatter.format(date);
}
