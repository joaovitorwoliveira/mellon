import type { Locale } from '@mellon/shared';

import { catalogs, type TranslationKey } from '@/common/i18n/catalog';
import { translate, type TranslationParams } from '@/common/i18n/t';

const LOCALES: Locale[] = ['en', 'pt-BR'];

const NEW_ALIASES = ['new', 'novo', 'nova', 'criar', 'create'];

export const TEMPLATE_COMMAND_SEARCH_ALIASES = [...NEW_ALIASES, 'template', 'templates'] as const;

export const CREATE_COMMAND_SEARCH_ALIASES = {
  newMarkdown: [...NEW_ALIASES, 'markdown', 'md'],
  newNote: [...NEW_ALIASES, 'note', 'nota'],
  newText: [...NEW_ALIASES, 'text', 'texto', 'txt'],
  newCanvas: [...NEW_ALIASES, 'canvas'],
  newFolder: [...NEW_ALIASES, 'folder', 'pasta'],
} as const satisfies Record<string, readonly string[]>;

export const ACTION_COMMAND_SEARCH_ALIASES = {
  openSettings: ['settings', 'setting', 'configurações', 'configuracoes', 'config', 'prefs'],
  theme: [
    'theme',
    'tema',
    'light',
    'claro',
    'dark',
    'escuro',
    'appearance',
    'aparência',
    'aparencia',
  ],
} as const;

export function buildCommandSearchTerms(
  keys: TranslationKey[],
  aliases: readonly string[] = [],
  paramsByLocale?: Partial<Record<Locale, TranslationParams>>,
): string[] {
  const terms = new Set<string>();

  for (const locale of LOCALES) {
    const params = paramsByLocale?.[locale];
    for (const key of keys) {
      terms.add(translate(catalogs[locale], locale, key, params).toLowerCase());
    }
  }

  for (const alias of aliases) {
    terms.add(alias.toLowerCase());
  }

  return [...terms];
}

export function matchesCommandPaletteSearch(
  query: string,
  label: string,
  searchTerms: readonly string[],
): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  if (label.toLowerCase().includes(q)) return true;
  return searchTerms.some((term) => term.includes(q));
}
