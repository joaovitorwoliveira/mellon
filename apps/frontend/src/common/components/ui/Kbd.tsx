import type { ReactNode } from 'react';

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex min-w-[22px] items-center justify-center rounded-[4px] border border-border-default px-[5px] font-mono text-[10px] text-text-muted">
      {children}
    </span>
  );
}
