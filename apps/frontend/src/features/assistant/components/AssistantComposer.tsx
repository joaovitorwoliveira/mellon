import { useRef, useState } from 'react';

import {
  MAX_ASSISTANT_MESSAGE_LENGTH,
  type AssistantUsageDto,
  type Locale,
  type SkillId,
} from '@mellon/shared';

import { SendIcon, StopIcon } from '@/common/components/icons';
import { Button, Tooltip } from '@/common/components/ui';
import { formatNumber, useTranslation } from '@/common/i18n';

import { useAssistantMentionPicker } from '../hooks/use-assistant-mention-picker';
import { ASSISTANT_SKILL_LABELS } from '../utils/assistant-skill-labels';
import { AssistantSkillPicker } from './AssistantSkillPicker';

export type AssistantComposerSendPayload = {
  content: string;
  mentionedFileIds: string[];
};

type AssistantComposerProps = {
  skillId: SkillId;
  onSkillChange: (skillId: SkillId) => void;
  isStreaming: boolean;
  onSend: (payload: AssistantComposerSendPayload) => void;
  onStop: () => void;
  usage?: AssistantUsageDto;
};

export function AssistantComposer({
  skillId,
  onSkillChange,
  isStreaming,
  onSend,
  onStop,
  usage,
}: AssistantComposerProps) {
  const { t, locale } = useTranslation();
  const [value, setValue] = useState('');
  const [mentionedFileIds, setMentionedFileIds] = useState<string[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const mentionPicker = useAssistantMentionPicker({
    value,
    onChange: setValue,
    onMention: (candidate) => {
      setMentionedFileIds((ids) => (ids.includes(candidate.id) ? ids : [...ids, candidate.id]));
    },
    disabled: isStreaming,
    textareaRef,
    containerRef,
  });

  const trimmed = value.trim();
  const overLimit = trimmed.length > MAX_ASSISTANT_MESSAGE_LENGTH;
  const canSend = !isStreaming && trimmed.length > 0 && !overLimit;

  const handleSend = () => {
    if (!canSend) return;
    onSend({ content: trimmed, mentionedFileIds });
    setValue('');
    setMentionedFileIds([]);
  };

  const percentUsed =
    usage && !usage.unlimited && usage.limit > 0
      ? Math.min(100, Math.round((usage.totalTokens / usage.limit) * 100))
      : null;

  return (
    <div ref={containerRef} className="relative flex-none border-t border-border-subtle p-3">
      <div className="mb-2 flex flex-col gap-1">
        <AssistantSkillPicker value={skillId} onChange={onSkillChange} disabled={isStreaming} />
        <p className="truncate text-[11px] leading-snug text-text-muted">
          {t(ASSISTANT_SKILL_LABELS[skillId].description)}
        </p>
      </div>
      <textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          mentionPicker.syncCaret();
        }}
        onClick={mentionPicker.syncCaret}
        onKeyUp={mentionPicker.syncCaret}
        onSelect={mentionPicker.syncCaret}
        onKeyDown={(e) => {
          if (mentionPicker.handleKeyDown(e)) return;
          if (e.key !== 'Enter' || e.shiftKey) return;
          e.preventDefault();
          handleSend();
        }}
        disabled={isStreaming}
        rows={3}
        placeholder={t('assistant.composer.placeholder')}
        className="w-full resize-none rounded-lg border border-border-default bg-bg-surface px-3 py-2.5 text-[13px] text-text-primary transition-colors placeholder:text-text-muted focus:border-accent-border disabled:cursor-not-allowed disabled:opacity-60"
      />
      {mentionPicker.overlay}
      <div className="mt-2 flex items-center justify-between gap-2">
        <span className={`text-[11px] ${overLimit ? 'text-danger-fg' : 'text-text-muted'}`}>
          {t('assistant.composer.charCount', {
            chars: trimmed.length,
            max: MAX_ASSISTANT_MESSAGE_LENGTH,
          })}
        </span>
        <div className="flex items-center gap-2">
          {usage && (
            <UsageIndicator
              unlimited={usage.unlimited}
              percentUsed={percentUsed}
              remaining={usage.remaining}
              limit={usage.limit}
              locale={locale}
            />
          )}
          {isStreaming ? (
            <Button variant="secondary" size="sm" onClick={onStop} className="gap-1.5">
              <StopIcon size={13} />
              {t('assistant.composer.stop')}
            </Button>
          ) : (
            <Button
              variant="primary"
              size="sm"
              onClick={handleSend}
              disabled={!canSend}
              className="gap-1.5"
            >
              <SendIcon size={13} />
              {t('assistant.composer.send')}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function UsageIndicator({
  unlimited,
  percentUsed,
  remaining,
  limit,
  locale,
}: {
  unlimited: boolean;
  percentUsed: number | null;
  remaining: number;
  limit: number;
  locale: Locale;
}) {
  const { t } = useTranslation();

  if (unlimited) {
    return <span className="text-[11px] text-text-muted">{t('assistant.usage.unlimited')}</span>;
  }

  if (percentUsed === null) return null;

  return (
    <Tooltip
      label={t('assistant.usage.remainingDetail', {
        remaining: formatNumber(remaining, locale),
        limit: formatNumber(limit, locale),
      })}
      side="top"
    >
      <span className="cursor-default text-[11px] text-text-muted">
        {t('assistant.usage.percentUsed', { percent: percentUsed })}
      </span>
    </Tooltip>
  );
}
