import type { ButtonHTMLAttributes, ReactNode } from 'react';

import { Tooltip } from './Tooltip';

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  tooltip?: string;
  tooltipSide?: 'top' | 'bottom';
};

export function IconButton({
  className = '',
  children,
  tooltip,
  tooltipSide = 'top',
  ...props
}: IconButtonProps) {
  const button = (
    <button
      className={`flex items-center justify-center rounded-[7px] border-none bg-transparent text-text-muted transition-colors hover:bg-bg-elevated hover:text-text-secondary ${className}`}
      {...props}
    >
      {children}
    </button>
  );

  if (!tooltip) return button;
  return (
    <Tooltip label={tooltip} side={tooltipSide}>
      {button}
    </Tooltip>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex min-w-[22px] items-center justify-center rounded-[4px] border border-border-default px-[5px] font-mono text-[10px] text-text-muted">
      {children}
    </span>
  );
}
