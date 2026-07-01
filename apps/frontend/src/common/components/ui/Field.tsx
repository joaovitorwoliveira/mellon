import type { InputHTMLAttributes, ReactNode } from 'react';

import { Input } from './Input';
import { FieldLabel } from './Label';

type FieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  inputSize?: 'sm' | 'md';
  trailing?: ReactNode;
};

export function Field({ label, inputSize = 'sm', trailing, className = '', ...props }: FieldProps) {
  return (
    <label className="block">
      {label ? <FieldLabel>{label}</FieldLabel> : null}
      {trailing ? (
        <div className="flex gap-2">
          <Input inputSize={inputSize} className={`flex-1 ${className}`} {...props} />
          {trailing}
        </div>
      ) : (
        <Input inputSize={inputSize} className={className} {...props} />
      )}
    </label>
  );
}
