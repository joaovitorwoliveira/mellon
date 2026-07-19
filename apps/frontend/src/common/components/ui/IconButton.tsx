import type { ButtonHTMLAttributes, ReactNode } from 'react';

import { Tooltip } from './Tooltip';

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  tooltip?: string;
  tooltipSide?: 'top' | 'bottom' | 'left' | 'right';
  children: ReactNode;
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
      className={`flex cursor-pointer items-center justify-center rounded-[7px] border-none bg-transparent text-text-muted transition-colors hover:bg-bg-elevated hover:text-text-secondary disabled:cursor-not-allowed ${className}`}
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
