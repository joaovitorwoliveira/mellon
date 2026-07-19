import { useRef, useState } from 'react';

import { SKILL_IDS, type SkillId } from '@mellon/shared';

import { ChevronDownIcon } from '@/common/components/icons';
import { useClickOutside } from '@/common/hooks/use-click-outside';
import { useTranslation, type TranslationKey } from '@/common/i18n';

type AssistantSkillPickerProps = {
  value: SkillId;
  onChange: (skillId: SkillId) => void;
  disabled?: boolean;
};

const SKILL_LABELS = {
  brainstorm: {
    name: 'assistant.skills.brainstorm.name',
    description: 'assistant.skills.brainstorm.description',
  },
  grill: {
    name: 'assistant.skills.grill.name',
    description: 'assistant.skills.grill.description',
  },
  spec: {
    name: 'assistant.skills.spec.name',
    description: 'assistant.skills.spec.description',
  },
  diagram: {
    name: 'assistant.skills.diagram.name',
    description: 'assistant.skills.diagram.description',
  },
} as const satisfies Record<SkillId, { name: TranslationKey; description: TranslationKey }>;

export function AssistantSkillPicker({ value, onChange, disabled }: AssistantSkillPickerProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  useClickOutside([containerRef], () => setOpen(false), open);

  const selected = SKILL_LABELS[value];

  return (
    <div ref={containerRef} className="relative min-w-0 flex-1">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t('assistant.skillPicker.label')}
        className="flex h-8 w-full min-w-0 items-center gap-1.5 rounded-[7px] border border-border-default bg-bg-surface px-2.5 text-left text-[12.5px] text-text-primary transition-colors hover:bg-bg-elevated disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span className="min-w-0 flex-1 truncate font-medium">{t(selected.name)}</span>
        <ChevronDownIcon size={13} className="flex-none text-text-muted" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute left-0 top-[calc(100%+6px)] z-50 w-[280px] overflow-hidden rounded-[10px] border border-border-default bg-bg-overlay py-1 shadow-[var(--shadow-md)]"
        >
          {SKILL_IDS.map((id) => {
            const labels = SKILL_LABELS[id];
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
                className={`flex w-full flex-col gap-0.5 border-none px-3 py-2 text-left transition-colors hover:bg-bg-elevated ${
                  isSelected ? 'bg-accent-subtle' : 'bg-transparent'
                }`}
              >
                <span
                  className={`text-[12.5px] font-medium ${isSelected ? 'text-accent' : 'text-text-primary'}`}
                >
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
