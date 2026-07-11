export type SettingsSection =
  | 'account'
  | 'appearance'
  | 'keyboard'
  | 'editor'
  | 'about'
  | 'workspace'
  | 'members'
  | 'integrations'
  | 'roadmap'
  | 'design-system';

export const WORKSPACE_PATH = '/workspace';
const SETTINGS_PREFIX = `${WORKSPACE_PATH}/settings`;

export function isBareSettingsPath(pathname: string) {
  return pathname === SETTINGS_PREFIX;
}

export function settingsPath(section: SettingsSection) {
  return `${SETTINGS_PREFIX}/${section}`;
}

export function isSettingsPath(pathname: string) {
  return pathname === SETTINGS_PREFIX || pathname.startsWith(`${SETTINGS_PREFIX}/`);
}

export function settingsSectionFromPath(pathname: string): SettingsSection | null {
  if (pathname === SETTINGS_PREFIX) return 'account';
  if (!pathname.startsWith(`${SETTINGS_PREFIX}/`)) return null;
  const section = pathname.slice(SETTINGS_PREFIX.length + 1);
  if (!section || section.includes('/')) return null;
  return section as SettingsSection;
}
