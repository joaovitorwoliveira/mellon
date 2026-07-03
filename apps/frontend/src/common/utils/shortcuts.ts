import type { ShortcutBinding } from '@/common/hooks/use-shortcut';

export type ShortcutGroupName = 'Workspace' | 'File tree' | 'Command palette';

export type ShortcutSpec = {
  binding: ShortcutBinding;
  label: string;
  group: ShortcutGroupName;
};

export const SHORTCUTS = {
  commandPalette: { binding: 'mod+k', label: 'Command palette', group: 'Workspace' },
  openSettings: { binding: 'mod+,', label: 'Settings', group: 'Workspace' },
  toggleSidebar: { binding: 'mod+b', label: 'Toggle sidebar', group: 'Workspace' },
  saveFile: { binding: 'mod+s', label: 'Save file', group: 'Workspace' },
  closeOverlay: { binding: 'escape', label: 'Close palette or settings', group: 'Workspace' },
  treeMove: {
    binding: ['arrowup', 'arrowdown'],
    label: 'Move selection',
    group: 'File tree',
  },
  treeRename: { binding: 'enter', label: 'Rename selected item', group: 'File tree' },
  paletteNavigate: {
    binding: ['arrowup', 'arrowdown'],
    label: 'Navigate results',
    group: 'Command palette',
  },
  paletteRun: { binding: 'enter', label: 'Run selected action', group: 'Command palette' },
} as const satisfies Record<string, ShortcutSpec>;

export const SHORTCUT_GROUP_ORDER: ShortcutGroupName[] = [
  'Workspace',
  'File tree',
  'Command palette',
];
