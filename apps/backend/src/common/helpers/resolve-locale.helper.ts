import { DEFAULT_LOCALE, SUPPORTED_LOCALES, type Locale } from '@mellon/shared';

const SUPPORTED_LOCALE_SET: ReadonlySet<string> = new Set(SUPPORTED_LOCALES);

export function resolveLocale(acceptLanguageHeader: string | undefined): Locale {
  if (acceptLanguageHeader && SUPPORTED_LOCALE_SET.has(acceptLanguageHeader)) {
    return acceptLanguageHeader as Locale;
  }
  return DEFAULT_LOCALE;
}
