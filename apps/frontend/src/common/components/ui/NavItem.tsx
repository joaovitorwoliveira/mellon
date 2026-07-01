import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';

type NavItemProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  active?: boolean;
  children: ReactNode;
};

export const NavItem = forwardRef<HTMLButtonElement, NavItemProps>(function NavItem(
  { active = false, children, className = '', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type="button"
      className={`mb-[2px] flex h-[34px] w-full cursor-pointer items-center rounded-[7px] border-none px-3 text-left text-[13px] transition-colors ${
        active
          ? 'bg-accent-subtle text-accent'
          : 'bg-transparent text-text-secondary hover:bg-bg-elevated'
      } ${className}`}
      {...props}
    >
      {children}
    </button>
  );
});
