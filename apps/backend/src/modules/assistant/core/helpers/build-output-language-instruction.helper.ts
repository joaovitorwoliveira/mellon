import type { Locale } from '@mellon/shared';

const LANGUAGE_INSTRUCTIONS: Record<Locale, string> = {
  en: 'Respond in English.',
  'pt-BR':
    'Respond in Brazilian Portuguese (pt-BR), including for technical terms where a natural pt-BR phrasing exists.',
};

export function buildOutputLanguageInstruction(locale: Locale): string {
  return LANGUAGE_INSTRUCTIONS[locale];
}
