import type { ReactNode } from 'react';

type LabelProps = {
  children: ReactNode;
  className?: string;
};

export function Label({ children, className = '' }: LabelProps) {
  return <div className={`mb-[7px] text-[12px] text-text-secondary ${className}`}>{children}</div>;
}

type FieldLabelProps = {
  children: ReactNode;
  className?: string;
};

export function FieldLabel({ children, className = '' }: FieldLabelProps) {
  return (
    <span className={`mb-1.5 block text-[12px] text-text-secondary ${className}`}>{children}</span>
  );
}

type FormErrorProps = {
  children: ReactNode;
  className?: string;
};

export function FormError({ children, className = '' }: FormErrorProps) {
  return (
    <p className={`text-[12px] text-danger-fg ${className}`} role="alert">
      {children}
    </p>
  );
}
