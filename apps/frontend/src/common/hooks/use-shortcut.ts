import { useEffect } from 'react';

export type ShortcutBinding = string | readonly string[];

type ShortcutOptions = {
  enabled?: boolean;
  capture?: boolean;
  ignoreInputs?: boolean;
};

function matchesToken(e: KeyboardEvent, token: string): boolean {
  const parts = token.split('+');
  const key = parts[parts.length - 1];
  const mod = parts.includes('mod');
  const shift = parts.includes('shift');
  const alt = parts.includes('alt');

  if (mod !== (e.metaKey || e.ctrlKey)) return false;
  if (shift !== e.shiftKey) return false;
  if (alt !== e.altKey) return false;
  return e.key.toLowerCase() === key;
}

function matchesBinding(e: KeyboardEvent, binding: ShortcutBinding): boolean {
  const tokens = Array.isArray(binding) ? binding : [binding];
  return tokens.some((token) => matchesToken(e, token));
}

function isTypingTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') {
    return true;
  }
  if (el.isContentEditable) return true;
  return el.closest('[contenteditable="true"]') != null;
}

export function useShortcut(
  binding: ShortcutBinding,
  handler: (e: KeyboardEvent) => void,
  options: ShortcutOptions = {},
): void {
  const { enabled = true, capture = false, ignoreInputs = false } = options;

  useEffect(() => {
    if (!enabled) return;

    const onKey = (e: KeyboardEvent) => {
      if (ignoreInputs && isTypingTarget(e.target)) return;
      if (!matchesBinding(e, binding)) return;
      e.preventDefault();
      handler(e);
    };

    window.addEventListener('keydown', onKey, { capture });
    return () => window.removeEventListener('keydown', onKey, { capture });
  }, [binding, handler, enabled, capture, ignoreInputs]);
}
