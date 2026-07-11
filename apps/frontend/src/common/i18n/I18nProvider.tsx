import { useMemo, type ReactNode } from 'react';

import type { Locale } from '@mellon/shared';

import { catalogs } from './catalog';
import { I18nContext, type I18nContextValue } from './i18n-context';

type I18nProviderProps = {
  locale: Locale;
  children: ReactNode;
};

export function I18nProvider({ locale, children }: I18nProviderProps) {
  const value = useMemo<I18nContextValue>(() => ({ locale, catalog: catalogs[locale] }), [locale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
