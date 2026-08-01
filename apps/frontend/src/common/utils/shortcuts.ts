import type { ShortcutBinding } from '@/common/hooks/use-shortcut';
import type { TranslationKey } from '@/common/i18n';

export type ShortcutGroupName = 'Workspace' | 'File tree' | 'Command palette';

export type ShortcutSpec = {
  binding: ShortcutBinding;
  labelKey: TranslationKey;
  group: ShortcutGroupName;
};

export const SHORTCUTS = {
  commandPalette: {
    binding: 'mod+k',
    labelKey: 'shell.shortcuts.commandPalette',
    group: 'Workspace',
  },
  openSettings: { binding: 'mod+,', labelKey: 'shell.shortcuts.openSettings', group: 'Workspace' },
  toggleSidebar: {
    binding: 'mod+b',
    labelKey: 'shell.shortcuts.toggleSidebar',
    group: 'Workspace',
  },
  toggleAssistant: {
    binding: 'mod+i',
    labelKey: 'shell.shortcuts.toggleAssistant',
    group: 'Workspace',
  },
  saveFile: { binding: 'mod+s', labelKey: 'shell.shortcuts.saveFile', group: 'Workspace' },
  closeOverlay: {
    binding: 'escape',
    labelKey: 'shell.shortcuts.closeOverlay',
    group: 'Workspace',
  },
  treeMove: {
    binding: ['arrowup', 'arrowdown'],
    labelKey: 'shell.shortcuts.treeMove',
    group: 'File tree',
  },
  treeRename: { binding: 'enter', labelKey: 'shell.shortcuts.treeRename', group: 'File tree' },
  paletteNavigate: {
    binding: ['arrowup', 'arrowdown'],
    labelKey: 'shell.shortcuts.paletteNavigate',
    group: 'Command palette',
  },
  paletteRun: {
    binding: 'enter',
    labelKey: 'shell.shortcuts.paletteRun',
    group: 'Command palette',
  },
} as const satisfies Record<string, ShortcutSpec>;

export const SHORTCUT_GROUP_ORDER: ShortcutGroupName[] = [
  'Workspace',
  'File tree',
  'Command palette',
];
