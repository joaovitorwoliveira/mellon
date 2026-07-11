import { ColumnsIcon, EyeIcon, SourceViewIcon } from '@/common/components/icons';
import { Tooltip } from '@/common/components/ui';
import { useTranslation, type TranslationKey } from '@/common/i18n';
import type { MarkdownViewMode } from '@/features/prefs/types/app-prefs.types';

const MODES: {
  mode: MarkdownViewMode;
  labelKey: TranslationKey;
  tooltipKey: TranslationKey;
  Icon: typeof SourceViewIcon;
}[] = [
  {
    mode: 'source',
    labelKey: 'editors.markdown.viewMode.source',
    tooltipKey: 'editors.markdown.viewMode.sourceTooltip',
    Icon: SourceViewIcon,
  },
  {
    mode: 'split',
    labelKey: 'editors.markdown.viewMode.split',
    tooltipKey: 'editors.markdown.viewMode.splitTooltip',
    Icon: ColumnsIcon,
  },
  {
    mode: 'preview',
    labelKey: 'editors.markdown.viewMode.preview',
    tooltipKey: 'editors.markdown.viewMode.previewTooltip',
    Icon: EyeIcon,
  },
];

type MarkdownViewModeToggleProps = {
  value: MarkdownViewMode;
  onChange: (mode: MarkdownViewMode) => void;
};

export function MarkdownViewModeToggle({ value, onChange }: MarkdownViewModeToggleProps) {
  const { t } = useTranslation();

  return (
    <div
      className="flex items-center gap-[2px] rounded-[9px] border border-border-subtle bg-bg-surface p-[3px]"
      role="radiogroup"
      aria-label={t('editors.markdown.viewMode.ariaLabel')}
    >
      {MODES.map(({ mode, labelKey, tooltipKey, Icon }) => {
        const label = t(labelKey);
        const tooltip = t(tooltipKey);
        const active = value === mode;
        return (
          <Tooltip key={mode} label={tooltip} side="bottom">
            <button
              type="button"
              role="radio"
              aria-checked={active}
              aria-label={label}
              onClick={() => onChange(mode)}
              className={`flex h-[26px] w-[28px] cursor-pointer items-center justify-center rounded-[6px] border-none transition-colors ${
                active
                  ? 'bg-accent-subtle text-accent'
                  : 'bg-transparent text-text-muted hover:bg-bg-elevated hover:text-text-secondary'
              }`}
            >
              <Icon size={15} />
            </button>
          </Tooltip>
        );
      })}
    </div>
  );
}
