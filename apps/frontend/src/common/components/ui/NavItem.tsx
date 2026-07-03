import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';

import { Tooltip } from './Tooltip';

type NavItemProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  active?: boolean;
  icon?: ReactNode;
  children: ReactNode;
  collapsed?: boolean;
  tooltip?: string;
};

export const NavItem = forwardRef<HTMLButtonElement, NavItemProps>(function NavItem(
  { active = false, icon, children, collapsed = false, tooltip, className = '', ...props },
  ref,
) {
  const button = (
    <button
      ref={ref}
      type="button"
      className={`mb-[2px] flex cursor-pointer items-center rounded-[7px] border-none transition-colors ${
        collapsed
          ? 'h-[36px] w-[36px] justify-center'
          : 'h-[34px] w-full justify-start gap-2.5 px-3'
      } ${
        active
          ? 'bg-accent-subtle text-accent'
          : 'bg-transparent text-text-secondary hover:bg-bg-elevated'
      } ${className}`}
      {...props}
    >
      {icon ? <span className="flex shrink-0 opacity-90">{icon}</span> : null}
      {!collapsed && <span className="min-w-0 truncate text-[13px]">{children}</span>}
    </button>
  );

  if (collapsed && tooltip) {
    return (
      <Tooltip label={tooltip} side="right">
        {button}
      </Tooltip>
    );
  }

  return button;
});
