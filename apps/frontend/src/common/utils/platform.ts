export function isMac(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Mac|iPhone|iPad|iPod/.test(navigator.platform);
}

export function modKeyLabel(): '⌘' | 'Ctrl' {
  return isMac() ? '⌘' : 'Ctrl';
}

export function formatShortcutKeys(keys: string[]): string[] {
  const mod = modKeyLabel();
  return keys.map((key) => (key === '⌘' ? mod : key));
}
