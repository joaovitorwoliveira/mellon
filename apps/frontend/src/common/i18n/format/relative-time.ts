import type { Locale } from '@mellon/shared';

const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 60 * SECONDS_PER_MINUTE;
const SECONDS_PER_DAY = 24 * SECONDS_PER_HOUR;

export function formatRelativeTime(iso: string, locale: Locale): string {
  const then = new Date(iso).getTime();
  const diffSeconds = Math.round((then - Date.now()) / 1000);
  const absSeconds = Math.abs(diffSeconds);
  const formatter = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });

  if (absSeconds < SECONDS_PER_MINUTE) {
    return formatter.format(0, 'second');
  }
  if (absSeconds < SECONDS_PER_HOUR) {
    return formatter.format(Math.trunc(diffSeconds / SECONDS_PER_MINUTE), 'minute');
  }
  if (absSeconds < SECONDS_PER_DAY) {
    return formatter.format(Math.trunc(diffSeconds / SECONDS_PER_HOUR), 'hour');
  }
  return formatter.format(Math.trunc(diffSeconds / SECONDS_PER_DAY), 'day');
}
