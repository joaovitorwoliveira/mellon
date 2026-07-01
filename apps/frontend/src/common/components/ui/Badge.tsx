import type { ReactNode } from 'react';

type BadgeVariant = 'accent' | 'muted' | 'count';

type BadgeProps = {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
};

const variantClasses: Record<BadgeVariant, string> = {
  accent: 'rounded-md bg-accent-subtle px-3 py-1.5 text-[12px] text-accent',
  muted: 'text-[11px] text-text-muted',
  count: 'rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-semibold text-accent-fg',
};

export function Badge({ children, variant = 'accent', className = '' }: BadgeProps) {
  return <span className={`${variantClasses[variant]} ${className}`}>{children}</span>;
}
