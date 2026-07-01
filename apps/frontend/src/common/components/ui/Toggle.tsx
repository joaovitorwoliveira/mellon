type ToggleProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  'aria-label'?: string;
};

export function Toggle({ checked, onChange, disabled, 'aria-label': ariaLabel }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-[22px] w-[38px] flex-none cursor-pointer rounded-full border-none transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
        checked ? 'bg-accent' : 'bg-border-default'
      }`}
    >
      <span
        className="absolute left-[3px] top-[3px] h-4 w-4 rounded-full bg-white shadow-(--shadow-sm) transition-transform duration-150"
        style={{ transform: checked ? 'translateX(15px)' : 'none' }}
      />
    </button>
  );
}
