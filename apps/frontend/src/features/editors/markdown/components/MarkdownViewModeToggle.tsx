import type { MarkdownViewMode } from '@/features/prefs/types/app-prefs.types';
import { ColumnsIcon, EyeIcon, SourceViewIcon } from '@/common/components/icons';

const MODES: { mode: MarkdownViewMode; label: string; Icon: typeof SourceViewIcon }[] = [
  { mode: 'source', label: 'Source', Icon: SourceViewIcon },
  { mode: 'split', label: 'Split', Icon: ColumnsIcon },
  { mode: 'preview', label: 'Preview', Icon: EyeIcon },
];

type MarkdownViewModeToggleProps = {
  value: MarkdownViewMode;
  onChange: (mode: MarkdownViewMode) => void;
};

export function MarkdownViewModeToggle({ value, onChange }: MarkdownViewModeToggleProps) {
  return (
    <div
      className="flex items-center gap-[2px] rounded-[9px] border border-border-subtle bg-bg-surface p-[3px]"
      role="radiogroup"
      aria-label="Markdown view mode"
    >
      {MODES.map(({ mode, label, Icon }) => {
        const active = value === mode;
        return (
          <button
            key={mode}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={label}
            title={label}
            onClick={() => onChange(mode)}
            className={`flex h-[26px] w-[28px] cursor-pointer items-center justify-center rounded-[6px] border-none transition-colors ${
              active
                ? 'bg-accent-subtle text-accent'
                : 'bg-transparent text-text-muted hover:bg-bg-elevated hover:text-text-secondary'
            }`}
          >
            <Icon size={15} />
          </button>
        );
      })}
    </div>
  );
}
