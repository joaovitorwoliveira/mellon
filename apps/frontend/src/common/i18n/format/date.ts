import type { Locale } from '@mellon/shared';

export function formatDate(
  iso: string,
  locale: Locale,
  options?: Intl.DateTimeFormatOptions,
): string {
  return new Intl.DateTimeFormat(locale, options).format(new Date(iso));
}
