import { createContext, useContext } from 'react';

import type { Locale } from '@mellon/shared';

import type { Catalog } from './catalog';

export type I18nContextValue = {
  locale: Locale;
  catalog: Catalog;
};

export const I18nContext = createContext<I18nContextValue | null>(null);

export function useI18nContext(): I18nContextValue {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error('useI18nContext must be used within an I18nProvider');
  }
  return context;
}
