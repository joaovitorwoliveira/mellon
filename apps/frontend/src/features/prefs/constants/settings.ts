import type { ComponentType } from 'react';

import {
  InfoIcon,
  KeyboardIcon,
  LayoutGridIcon,
  RouteIcon,
  PaletteIcon,
  PenLineIcon,
  UserIcon,
  UsersIcon,
} from '@/common/components/icons';
import { modKeyLabel } from '@/common/utils/platform';

import type { SettingsSection } from '../types/app-prefs.types';

export type SettingsNavItem = {
  key: SettingsSection;
  label: string;
  icon: ComponentType<{ size?: number }>;
};

export const settingsNav: SettingsNavItem[] = [
  { key: 'account', label: 'Account', icon: UserIcon },
  { key: 'appearance', label: 'Appearance', icon: PaletteIcon },
  { key: 'keyboard', label: 'Keyboard', icon: KeyboardIcon },
  { key: 'editor', label: 'Editor', icon: PenLineIcon },
  { key: 'about', label: 'About', icon: InfoIcon },
];

export function getSettingsNav(options: {
  hasWorkspace: boolean;
  isAdmin: boolean;
}): SettingsNavItem[] {
  return [
    ...settingsNav,
    ...(options.hasWorkspace
      ? [{ key: 'members' as const, label: 'Members', icon: UsersIcon }]
      : []),
    { key: 'roadmap', label: 'Roadmap', icon: RouteIcon },
    ...(options.isAdmin
      ? [{ key: 'design-system' as const, label: 'Design system', icon: LayoutGridIcon }]
      : []),
  ];
}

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
