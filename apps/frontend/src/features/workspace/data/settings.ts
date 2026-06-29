import type { SettingsSection } from '../types/workspace.types';

/** Left-nav sections of the settings overlay, in order. */
export const settingsNav: { key: SettingsSection; label: string }[] = [
  { key: 'account', label: 'Account' },
  { key: 'appearance', label: 'Appearance' },
  { key: 'keyboard', label: 'Keyboard' },
  { key: 'editor', label: 'Editor' },
  { key: 'about', label: 'About' },
];

/** Keyboard shortcuts shown in the Keyboard settings section. */
export const shortcuts: { keys: string[]; label: string }[] = [
  { keys: ['⌘', 'K'], label: 'Open command palette' },
  { keys: ['⌘', ','], label: 'Open settings' },
  { keys: ['⌘', 'J'], label: 'Toggle theme' },
  { keys: ['⌘', 'N'], label: 'New note' },
  { keys: ['⌘', '⇧', 'N'], label: 'New folder' },
  { keys: ['⌘', 'B'], label: 'Toggle sidebar' },
  { keys: ['Esc'], label: 'Close palette / settings' },
];

/** Read-only account profile shown in the Account section (mock). */
export const account = {
  initial: 'G',
  displayName: 'Gandalf the Grey',
  email: 'gandalf@mellon.app',
  plan: 'Free plan',
};

export const about = {
  name: 'Mellon',
  version: 'v0.1.0 · June 2026',
  description:
    'A quiet personal workspace for developers. Organize knowledge in folders, iterate on text, markdown, and a visual canvas — calm, focused, out of your way.',
};
