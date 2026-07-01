import type { InputHTMLAttributes, ReactNode } from 'react';

type InputSize = 'sm' | 'md';

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  inputSize?: InputSize;
};

const sizeClasses: Record<InputSize, string> = {
  sm: 'h-9 rounded-[8px] px-3 text-[13px]',
  md: 'h-[36px] rounded-lg px-3 text-[13.5px]',
};

export function Input({ inputSize = 'sm', className = '', ...props }: InputProps) {
  return (
    <input
      className={`w-full border border-border-default bg-bg-surface text-text-primary outline-none transition-colors placeholder:text-text-muted focus:border-accent-border disabled:cursor-not-allowed disabled:opacity-60 ${sizeClasses[inputSize]} ${className}`}
      {...props}
    />
  );
}

type ReadOnlyFieldProps = {
  children: ReactNode;
  title?: string;
  className?: string;
};

export function ReadOnlyField({ children, title, className = '' }: ReadOnlyFieldProps) {
  return (
    <div
      title={title}
      className={`flex h-[36px] items-center rounded-lg border border-border-default bg-bg-elevated px-3 text-[13.5px] text-text-muted ${className}`}
    >
      {children}
    </div>
  );
}
