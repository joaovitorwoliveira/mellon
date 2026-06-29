import type { AccentKey } from '../types/workspace.types';

/** The 10 selectable accent swatches (Appearance settings). Hex mirrors tokens.css. */
export const accents: { key: AccentKey; hex: string }[] = [
  { key: 'indigo', hex: '#6571e3' },
  { key: 'blue', hex: '#5b82e6' },
  { key: 'cyan', hex: '#3aa6c9' },
  { key: 'teal', hex: '#1fb39c' },
  { key: 'green', hex: '#43a86d' },
  { key: 'amber', hex: '#c1973f' },
  { key: 'orange', hex: '#cf7a52' },
  { key: 'rose', hex: '#cf6a84' },
  { key: 'violet', hex: '#9b6cf0' },
  { key: 'slate', hex: '#8590a8' },
];
