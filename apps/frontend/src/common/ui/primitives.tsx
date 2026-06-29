import type { ButtonHTMLAttributes, ReactNode } from 'react';

export function IconButton({
  className = '',
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={`flex items-center justify-center rounded-[7px] border-none bg-transparent text-text-muted transition-colors hover:bg-bg-elevated hover:text-text-secondary ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex min-w-[22px] items-center justify-center rounded-[4px] border border-border-default px-[5px] font-mono text-[10px] text-text-muted">
      {children}
    </span>
  );
}
