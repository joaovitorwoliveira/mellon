import { useRef, useState } from 'react';

import { SKILL_IDS, type SkillId } from '@mellon/shared';

import { ChevronDownIcon } from '@/common/components/icons';
import { useClickOutside } from '@/common/hooks/use-click-outside';
import { useTranslation } from '@/common/i18n';

import { ASSISTANT_SKILL_LABELS } from '../utils/assistant-skill-labels';

type AssistantSkillPickerProps = {
  value: SkillId;
  onChange: (skillId: SkillId) => void;
  disabled?: boolean;
};

export function AssistantSkillPicker({ value, onChange, disabled }: AssistantSkillPickerProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  useClickOutside([containerRef], () => setOpen(false), open);

  const selected = ASSISTANT_SKILL_LABELS[value];

  return (
    <div ref={containerRef} className="relative min-w-0 flex-1">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t('assistant.skillPicker.label')}
        title={t('assistant.skillPicker.tooltip')}
        className="flex h-9 w-full min-w-0 items-center gap-2 rounded-[7px] border border-border-default bg-bg-surface px-2.5 text-left transition-colors hover:bg-bg-elevated disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span className="min-w-0 flex-1 truncate text-[12.5px]">
          <span className="text-text-muted">{t('assistant.skillPicker.agentPrefix')}</span>
          <span className="font-medium text-text-primary">{t(selected.name)}</span>
        </span>
        <ChevronDownIcon size={13} className="flex-none text-text-muted" />
      </button>

      {open && (
        <div
          role="menu"
          aria-label={t('assistant.skillPicker.menuLabel')}
          className="absolute bottom-[calc(100%+6px)] left-0 z-50 w-[min(320px,calc(100vw-24px))] overflow-hidden rounded-[10px] border border-border-default bg-bg-overlay py-1 shadow-[var(--shadow-md)]"
        >
          <div className="border-b border-border-subtle px-3 py-2">
            <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-text-muted">
              {t('assistant.skillPicker.menuLabel')}
            </p>
            <p className="mt-0.5 text-[11px] leading-snug text-text-secondary">
              {t('assistant.skillPicker.menuHint')}
            </p>
          </div>
          {SKILL_IDS.map((id) => {
            const labels = ASSISTANT_SKILL_LABELS[id];
            const isSelected = id === value;
            return (
              <button
                key={id}
                type="button"
                role="menuitem"
                onClick={() => {
                  onChange(id);
                  setOpen(false);
                }}
                className={`flex w-full flex-col gap-0.5 border-none px-3 py-2.5 text-left transition-colors hover:bg-bg-elevated ${
                  isSelected ? 'bg-accent-subtle' : 'bg-transparent'
                }`}
              >
                <span
                  className={`text-[12.5px] font-medium ${isSelected ? 'text-accent' : 'text-text-primary'}`}
                >
                  {t('assistant.skillPicker.agentPrefix')}
                  {t(labels.name)}
                </span>
                <span className="text-[11px] leading-snug text-text-muted">
                  {t(labels.description)}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
