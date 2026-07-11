import type { Locale } from '@mellon/shared';

import type { Catalog, TranslationKey } from './catalog';
import {
  INTERPOLATION_PATTERN,
  PLURAL_CATEGORY_ONE,
  PLURAL_ONE_SUFFIX,
  PLURAL_OTHER_SUFFIX,
} from './constants';

export type TranslationParams = Record<string, string | number>;

export function translate(
  catalog: Catalog,
  locale: Locale,
  key: TranslationKey,
  params?: TranslationParams,
): string {
  const resolvedKey = resolveKey(catalog, locale, key, params);
  const template = getPath(catalog, resolvedKey);

  if (typeof template !== 'string') {
    throw new Error(`Missing translation for key "${resolvedKey}"`);
  }

  return interpolate(template, params);
}

function resolveKey(
  catalog: Catalog,
  locale: Locale,
  key: string,
  params: TranslationParams | undefined,
): string {
  const count = params?.count;
  if (typeof count !== 'number') return key;

  const category = new Intl.PluralRules(locale).select(count);
  const suffix = category === PLURAL_CATEGORY_ONE ? PLURAL_ONE_SUFFIX : PLURAL_OTHER_SUFFIX;
  const pluralKey = `${key}${suffix}`;
  if (typeof getPath(catalog, pluralKey) === 'string') return pluralKey;

  const otherKey = `${key}${PLURAL_OTHER_SUFFIX}`;
  if (typeof getPath(catalog, otherKey) === 'string') return otherKey;

  return key;
}

function getPath(catalog: Catalog, path: string): unknown {
  return path.split('.').reduce<unknown>((node, segment) => {
    if (node !== null && typeof node === 'object' && segment in node) {
      return (node as Record<string, unknown>)[segment];
    }
    return undefined;
  }, catalog);
}

function interpolate(template: string, params: TranslationParams | undefined): string {
  if (!params) return template;

  return template.replace(INTERPOLATION_PATTERN, (_match, name: string) => {
    const value = params[name];
    if (value === undefined) {
      throw new Error(`Missing interpolation param "${name}" for translation "${template}"`);
    }
    return String(value);
  });
}
