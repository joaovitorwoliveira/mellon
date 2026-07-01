import type { ButtonHTMLAttributes } from 'react';

type MenuItemVariant = 'default' | 'danger';

type MenuItemProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: MenuItemVariant;
};

const variantClasses: Record<MenuItemVariant, string> = {
  default: 'text-text-primary',
  danger: 'text-danger-fg',
};

export function MenuItem({
  variant = 'default',
  className = '',
  type = 'button',
  ...props
}: MenuItemProps) {
  return (
    <button
      type={type}
      className={`flex h-[32px] w-full cursor-pointer items-center border-none bg-transparent px-3 text-left text-[12.5px] transition-colors hover:bg-bg-elevated ${variantClasses[variant]} ${className}`}
      {...props}
    />
  );
}
