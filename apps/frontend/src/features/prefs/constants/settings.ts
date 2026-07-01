import type { ComponentType } from 'react';

import {
  BriefcaseIcon,
  InfoIcon,
  KeyboardIcon,
  LayoutGridIcon,
  PaletteIcon,
  PenLineIcon,
  RouteIcon,
  UserIcon,
  UsersIcon,
} from '@/common/components/icons';
import { formatBinding } from '@/common/utils/platform';
import { SHORTCUT_GROUP_ORDER, SHORTCUTS } from '@/common/utils/shortcuts';

import type { SettingsSection } from '../types/app-prefs.types';

export type SettingsNavItem = {
  key: SettingsSection;
  label: string;
  icon: ComponentType<{ size?: number }>;
};

export type SettingsNavGroup = {
  title: string;
  items: SettingsNavItem[];
};

export function getSettingsNavGroups(options: {
  hasWorkspace: boolean;
  isAdmin: boolean;
}): SettingsNavGroup[] {
  return [
    {
      title: 'Account',
      items: [
        { key: 'account', label: 'Account', icon: UserIcon },
        { key: 'appearance', label: 'Appearance', icon: PaletteIcon },
        { key: 'keyboard', label: 'Keyboard', icon: KeyboardIcon },
        { key: 'editor', label: 'Editor', icon: PenLineIcon },
      ],
    },
    ...(options.hasWorkspace
      ? [
          {
            title: 'Workspace',
            items: [
              { key: 'workspace' as const, label: 'Workspace', icon: BriefcaseIcon },
              { key: 'members' as const, label: 'Members', icon: UsersIcon },
            ],
          },
        ]
      : []),
    {
      title: 'App',
      items: [
        { key: 'about' as const, label: 'About', icon: InfoIcon },
        { key: 'roadmap' as const, label: 'Roadmap', icon: RouteIcon },
        ...(options.isAdmin
          ? [
              {
                key: 'design-system' as const,
                label: 'Design system',
                icon: LayoutGridIcon,
              },
            ]
          : []),
      ],
    },
  ];
}

export type ShortcutEntry = { keys: string[]; label: string };

export function getShortcutGroups(): { name: string; items: ShortcutEntry[] }[] {
  const specs = Object.values(SHORTCUTS);
  return SHORTCUT_GROUP_ORDER.map((name) => ({
    name,
    items: specs
      .filter((spec) => spec.group === name)
      .map((spec) => ({ keys: formatBinding(spec.binding), label: spec.label })),
  }));
}

export const about = {
  name: 'Mellon',
  version: 'v0.1.0 · June 2026',
  description:
    'A quiet personal workspace for developers. Organize knowledge in folders, iterate on text, markdown, and a visual canvas — calm, focused, out of your way.',
  authorLinkedInUrl: 'https://www.linkedin.com/in/joaovitorwoliveira/',
};
