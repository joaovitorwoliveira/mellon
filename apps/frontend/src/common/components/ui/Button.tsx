import type { ButtonHTMLAttributes } from 'react';

type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'ghost'
  | 'danger'
  | 'danger-outline'
  | 'warning'
  | 'warning-solid'
  | 'accent-subtle';

type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'border-none bg-accent text-accent-fg hover:opacity-90',
  secondary:
    'border border-border-default bg-bg-surface text-text-secondary hover:bg-bg-elevated hover:text-text-primary',
  ghost:
    'border-none bg-transparent text-text-secondary hover:bg-bg-elevated hover:text-text-primary',
  danger: 'border border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500/20',
  'danger-outline':
    'border border-border-default text-text-muted hover:border-rose-400 hover:text-rose-400',
  warning: 'border border-amber-500/40 text-amber-100 hover:bg-amber-500/20',
  'warning-solid': 'border-none bg-amber-500/25 text-amber-100 hover:bg-amber-500/35',
  'accent-subtle': 'border border-accent-border bg-accent-subtle text-accent hover:opacity-90',
};

const sizeClasses: Record<ButtonSize, string> = {
  xs: 'rounded-[5px] px-2 py-1 text-[11px]',
  sm: 'h-8 rounded-[7px] px-[14px] text-[12.5px]',
  md: 'h-9 rounded-[8px] px-4 text-[13px]',
  lg: 'h-[34px] rounded-lg px-4 text-[13px]',
};

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex cursor-pointer items-center justify-center font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      {...props}
    />
  );
}
