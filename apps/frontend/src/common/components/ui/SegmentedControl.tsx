import type { ReactNode } from 'react';

type SegmentedControlProps<T extends string> = {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: ReactNode }[];
  className?: string;
  size?: 'sm' | 'md';
};

const sizeClasses = {
  sm: 'rounded-[9px] p-1',
  md: 'rounded-[10px] p-1',
};

const itemSizeClasses = {
  sm: 'h-[30px] rounded-md px-4 text-[12.5px]',
  md: 'rounded-[8px] py-1.5 text-[12.5px]',
};

export function SegmentedControl<T extends string>({
  value,
  onChange,
  options,
  className = '',
  size = 'sm',
}: SegmentedControlProps<T>) {
  return (
    <div
      className={`inline-flex gap-1 border border-border-subtle bg-bg-surface ${sizeClasses[size]} ${className}`}
      role="group"
    >
      {options.map((option) => {
        const active = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            className={`flex-1 cursor-pointer border font-medium capitalize transition-colors ${
              active
                ? 'border-border-default bg-bg-elevated text-text-primary shadow-sm'
                : 'border-transparent bg-transparent text-text-secondary'
            } ${itemSizeClasses[size]}`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
