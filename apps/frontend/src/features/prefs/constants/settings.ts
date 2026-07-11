import type { ComponentType } from 'react';

import {
  BriefcaseIcon,
  GithubIcon,
  InfoIcon,
  KeyboardIcon,
  LayoutGridIcon,
  PaletteIcon,
  PenLineIcon,
  RouteIcon,
  UserIcon,
  UsersIcon,
} from '@/common/components/icons';
import type { TranslationKey } from '@/common/i18n';
import { formatBinding } from '@/common/utils/platform';
import { SHORTCUT_GROUP_ORDER, SHORTCUTS, type ShortcutGroupName } from '@/common/utils/shortcuts';

import type { SettingsSection } from '../types/app-prefs.types';

export type SettingsNavItem = {
  key: SettingsSection;
  labelKey: TranslationKey;
  icon: ComponentType<{ size?: number }>;
};

export type SettingsNavGroup = {
  titleKey: TranslationKey;
  items: SettingsNavItem[];
};

export function getSettingsNavGroups(options: {
  hasWorkspace: boolean;
  isAdmin: boolean;
}): SettingsNavGroup[] {
  return [
    {
      titleKey: 'shell.settingsNav.groupAccount',
      items: [
        { key: 'account', labelKey: 'shell.settingsNav.account', icon: UserIcon },
        { key: 'appearance', labelKey: 'shell.settingsNav.appearance', icon: PaletteIcon },
        { key: 'keyboard', labelKey: 'shell.settingsNav.keyboard', icon: KeyboardIcon },
        { key: 'editor', labelKey: 'shell.settingsNav.editor', icon: PenLineIcon },
      ],
    },
    ...(options.hasWorkspace
      ? [
          {
            titleKey: 'shell.settingsNav.groupWorkspace' as const,
            items: [
              {
                key: 'workspace' as const,
                labelKey: 'shell.settingsNav.workspace' as const,
                icon: BriefcaseIcon,
              },
              {
                key: 'members' as const,
                labelKey: 'shell.settingsNav.members' as const,
                icon: UsersIcon,
              },
              {
                key: 'integrations' as const,
                labelKey: 'shell.settingsNav.integrations' as const,
                icon: GithubIcon,
              },
            ],
          },
        ]
      : []),
    {
      titleKey: 'shell.settingsNav.groupApp',
      items: [
        { key: 'about' as const, labelKey: 'shell.settingsNav.about' as const, icon: InfoIcon },
        {
          key: 'roadmap' as const,
          labelKey: 'shell.settingsNav.roadmap' as const,
          icon: RouteIcon,
        },
        ...(options.isAdmin
          ? [
              {
                key: 'design-system' as const,
                labelKey: 'shell.settingsNav.designSystem' as const,
                icon: LayoutGridIcon,
              },
            ]
          : []),
      ],
    },
  ];
}

export type ShortcutEntry = { keys: string[]; labelKey: TranslationKey };

const SHORTCUT_GROUP_TITLE_KEYS: Record<ShortcutGroupName, TranslationKey> = {
  Workspace: 'shell.shortcuts.groupWorkspace',
  'File tree': 'shell.shortcuts.groupFileTree',
  'Command palette': 'shell.shortcuts.groupCommandPalette',
};

export function getShortcutGroups(): { nameKey: TranslationKey; items: ShortcutEntry[] }[] {
  const specs = Object.values(SHORTCUTS);
  return SHORTCUT_GROUP_ORDER.map((name) => ({
    nameKey: SHORTCUT_GROUP_TITLE_KEYS[name],
    items: specs
      .filter((spec) => spec.group === name)
      .map((spec) => ({ keys: formatBinding(spec.binding), labelKey: spec.labelKey })),
  }));
}

export const about = {
  name: 'Mellon',
  version: 'v0.1.0 · June 2026',
  authorLinkedInUrl: 'https://www.linkedin.com/in/joaovitorwoliveira/',
};
