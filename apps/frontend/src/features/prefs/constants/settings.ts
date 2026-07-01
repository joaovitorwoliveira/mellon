import { modKeyLabel } from '@/common/utils/platform';

import type { SettingsSection } from '../types/app-prefs.types';

export const settingsNav: { key: SettingsSection; label: string }[] = [
  { key: 'account', label: 'Account' },
  { key: 'appearance', label: 'Appearance' },
  { key: 'keyboard', label: 'Keyboard' },
  { key: 'editor', label: 'Editor' },
  { key: 'about', label: 'About' },
];

export type ShortcutEntry = { keys: string[]; label: string };

export function getShortcutGroups(): { name: string; items: ShortcutEntry[] }[] {
  const mod = modKeyLabel();
  return [
    {
      name: 'Workspace',
      items: [
        { keys: [mod, 'K'], label: 'Command palette' },
        { keys: [mod, ','], label: 'Settings' },
        { keys: [mod, 'S'], label: 'Save file' },
        { keys: ['Esc'], label: 'Close palette or settings' },
      ],
    },
    {
      name: 'File tree',
      items: [
        { keys: ['↑', '↓'], label: 'Move selection' },
        { keys: ['↵'], label: 'Rename selected item' },
      ],
    },
    {
      name: 'Command palette',
      items: [
        { keys: ['↑', '↓'], label: 'Navigate results' },
        { keys: ['↵'], label: 'Run selected action' },
      ],
    },
  ];
}

export const about = {
  name: 'Mellon',
  version: 'v0.1.0 · June 2026',
  description:
    'A quiet personal workspace for developers. Organize knowledge in folders, iterate on text, markdown, and a visual canvas — calm, focused, out of your way.',
  authorLinkedInUrl: 'https://www.linkedin.com/in/joaovitorwoliveira/',
};
