export function isMac(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Mac|iPhone|iPad|iPod/.test(navigator.platform);
}

export function modKeyLabel(): '⌘' | 'Ctrl' {
  return isMac() ? '⌘' : 'Ctrl';
}

const DISPLAY_OVERRIDES: Record<string, string> = {
  arrowup: '↑',
  arrowdown: '↓',
  arrowleft: '←',
  arrowright: '→',
  enter: '↵',
  escape: 'Esc',
};

function displayToken(token: string): string {
  if (token === 'mod') return modKeyLabel();
  return DISPLAY_OVERRIDES[token] ?? token.toUpperCase();
}

export function formatBinding(binding: string | readonly string[]): string[] {
  if (Array.isArray(binding)) return binding.map(displayToken);
  return (binding as string).split('+').map(displayToken);
}
