import { useState } from 'react';

import { MAX_ASSISTANT_MESSAGE_LENGTH } from '@mellon/shared';

import { SendIcon, StopIcon } from '@/common/components/icons';
import { Button } from '@/common/components/ui';
import { useTranslation } from '@/common/i18n';

type AssistantComposerProps = {
  isStreaming: boolean;
  onSend: (content: string) => void;
  onStop: () => void;
};

export function AssistantComposer({ isStreaming, onSend, onStop }: AssistantComposerProps) {
  const { t } = useTranslation();
  const [value, setValue] = useState('');

  const trimmed = value.trim();
  const overLimit = trimmed.length > MAX_ASSISTANT_MESSAGE_LENGTH;
  const canSend = !isStreaming && trimmed.length > 0 && !overLimit;

  const handleSend = () => {
    if (!canSend) return;
    onSend(trimmed);
    setValue('');
  };

  return (
    <div className="flex-none border-t border-border-subtle p-3">
      <textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== 'Enter' || e.shiftKey) return;
          e.preventDefault();
          handleSend();
        }}
        disabled={isStreaming}
        rows={3}
        placeholder={t('assistant.composer.placeholder')}
        className="w-full resize-none rounded-lg border border-border-default bg-bg-surface px-3 py-2.5 text-[13px] text-text-primary transition-colors placeholder:text-text-muted focus:border-accent-border disabled:cursor-not-allowed disabled:opacity-60"
      />
      <div className="mt-2 flex items-center justify-between">
        <span className={`text-[11px] ${overLimit ? 'text-danger-fg' : 'text-text-muted'}`}>
          {t('assistant.composer.charCount', {
            chars: trimmed.length,
            max: MAX_ASSISTANT_MESSAGE_LENGTH,
          })}
        </span>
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
  );
}
