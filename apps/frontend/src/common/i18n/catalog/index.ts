import type { Locale } from '@mellon/shared';

import { PLURAL_ONE_SUFFIX, PLURAL_OTHER_SUFFIX } from '../constants';
import { en } from './en';
import { ptBR } from './pt-BR';
import type { CatalogShape } from './shape';

export type Catalog = CatalogShape<typeof en>;

export const catalogs: Record<Locale, Catalog> = {
  en,
  'pt-BR': ptBR,
};

type DotNestedKeys<T, Prefix extends string = ''> = {
  [K in keyof T & string]: T[K] extends string
    ? `${Prefix}${K}`
    : DotNestedKeys<T[K], `${Prefix}${K}.`>;
}[keyof T & string];

type StripPluralSuffix<K extends string> = K extends `${infer Base}${typeof PLURAL_ONE_SUFFIX}`
  ? Base
  : K extends `${infer Base}${typeof PLURAL_OTHER_SUFFIX}`
    ? Base
    : K;

export type TranslationKey = StripPluralSuffix<DotNestedKeys<typeof en>>;
