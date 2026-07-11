import { useCallback } from 'react';

import type { Locale } from '@mellon/shared';

import type { TranslationKey } from './catalog';
import { useI18nContext } from './i18n-context';
import { translate, type TranslationParams } from './t';

type UseTranslationResult = {
  t: (key: TranslationKey, params?: TranslationParams) => string;
  locale: Locale;
};

export function useTranslation(): UseTranslationResult {
  const { locale, catalog } = useI18nContext();

  const t = useCallback(
    (key: TranslationKey, params?: TranslationParams) => translate(catalog, locale, key, params),
    [catalog, locale],
  );

  return { t, locale };
}
