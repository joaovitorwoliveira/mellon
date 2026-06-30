import { useEffect, useRef } from 'react';

export type DebouncedCallback<T extends (...args: never[]) => void> = T & {
  flush: () => void;
  cancel: () => void;
};

export function useDebouncedCallback<T extends (...args: never[]) => void>(
  callback: T,
  delayMs: number,
): DebouncedCallback<T> {
  const callbackRef = useRef(callback);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingRef = useRef<Parameters<T> | null>(null);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  const cancel = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
  };

  const flush = () => {
    if (!pendingRef.current) return;
    const args = pendingRef.current;
    pendingRef.current = null;
    cancel();
    callbackRef.current(...args);
  };

  useEffect(() => () => cancel(), []);

  const debounced = ((...args: Parameters<T>) => {
    pendingRef.current = args;
    cancel();
    timerRef.current = setTimeout(() => {
      pendingRef.current = null;
      timerRef.current = null;
      callbackRef.current(...args);
    }, delayMs);
  }) as DebouncedCallback<T>;

  debounced.flush = flush;
  debounced.cancel = cancel;
  return debounced;
}
