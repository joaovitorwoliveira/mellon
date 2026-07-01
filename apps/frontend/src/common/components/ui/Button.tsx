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
  danger: 'border border-danger/30 bg-danger/10 text-danger-fg hover:bg-danger/20',
  'danger-outline':
    'border border-border-default text-text-secondary hover:border-danger-fg hover:text-danger-fg',
  warning: 'border border-warning/40 text-warning-fg hover:bg-warning/20',
  'warning-solid': 'border-none bg-warning/25 text-warning-fg hover:bg-warning/35',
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
