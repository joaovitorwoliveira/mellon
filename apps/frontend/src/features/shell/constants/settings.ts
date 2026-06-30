import type { SettingsSection } from '../types/workspace.types';

export const settingsNav: { key: SettingsSection; label: string }[] = [
  { key: 'account', label: 'Account' },
  { key: 'appearance', label: 'Appearance' },
  { key: 'keyboard', label: 'Keyboard' },
  { key: 'editor', label: 'Editor' },
  { key: 'about', label: 'About' },
];

export type ShortcutEntry = { keys: string[]; label: string };

export const shortcutGroups: { name: string; items: ShortcutEntry[] }[] = [
  {
    name: 'Workspace',
    items: [
      { keys: ['⌘', 'K'], label: 'Command palette' },
      { keys: ['⌘', ','], label: 'Settings' },
      { keys: ['⌘', 'S'], label: 'Save file' },
      { keys: ['Esc'], label: 'Close palette or settings' },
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

export const about = {
  name: 'Mellon',
  version: 'v0.1.0 · June 2026',
  description:
    'A quiet personal workspace for developers. Organize knowledge in folders, iterate on text, markdown, and a visual canvas — calm, focused, out of your way.',
};
