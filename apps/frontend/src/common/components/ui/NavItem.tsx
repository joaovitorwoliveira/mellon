import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';

type NavItemProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  active?: boolean;
  icon?: ReactNode;
  children: ReactNode;
};

export const NavItem = forwardRef<HTMLButtonElement, NavItemProps>(function NavItem(
  { active = false, icon, children, className = '', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type="button"
      className={`mb-[2px] flex h-[34px] w-full cursor-pointer items-center gap-2.5 rounded-[7px] border-none px-3 text-left text-[13px] transition-colors ${
        active
          ? 'bg-accent-subtle text-accent'
          : 'bg-transparent text-text-secondary hover:bg-bg-elevated'
      } ${className}`}
      {...props}
    >
      {icon ? <span className="flex shrink-0 opacity-90">{icon}</span> : null}
      <span className="min-w-0 truncate">{children}</span>
    </button>
  );
});
