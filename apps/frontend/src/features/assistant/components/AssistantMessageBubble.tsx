import type { AssistantMessageRole, AssistantMessageStatus } from '@mellon/shared';

import { Badge } from '@/common/components/ui';
import { useTranslation } from '@/common/i18n';

import { AssistantMarkdown } from './AssistantMarkdown';

type AssistantMessageBubbleProps = {
  role: AssistantMessageRole;
  content: string;
  status?: AssistantMessageStatus;
  pending?: boolean;
  activityLabel?: string | null;
};

export function AssistantMessageBubble({
  role,
  content,
  status = 'complete',
  pending = false,
  activityLabel = null,
}: AssistantMessageBubbleProps) {
  const { t } = useTranslation();
  const isUser = role === 'user';
  const showActivity = pending && content.length === 0;

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[88%] rounded-lg px-3 py-2 text-[13px] leading-relaxed ${
          isUser
            ? 'whitespace-pre-wrap bg-bg-elevated text-text-primary'
            : 'border border-border-subtle bg-bg-surface text-text-primary'
        }`}
      >
        {showActivity ? (
          <div className="flex items-center gap-2 text-text-secondary" aria-live="polite">
            <span className="flex gap-1" aria-hidden>
              <span className="assistant-typing-dot size-1.5 rounded-full bg-text-muted" />
              <span className="assistant-typing-dot size-1.5 rounded-full bg-text-muted" />
              <span className="assistant-typing-dot size-1.5 rounded-full bg-text-muted" />
            </span>
            <span className="text-[12.5px]">
              {activityLabel ?? t('assistant.message.thinking')}
            </span>
          </div>
        ) : content.length > 0 ? (
          isUser ? (
            content
          ) : (
            <div className="relative">
              <AssistantMarkdown markdown={content} />
              {pending && (
                <span
                  className="ml-0.5 inline-block h-[0.9em] w-[2px] translate-y-[0.15em] bg-accent/80 align-baseline animate-pulse"
                  aria-hidden
                />
              )}
            </div>
          )
        ) : null}
        {status !== 'complete' && (
          <div className="mt-1.5">
            <Badge variant="muted">
              {t(
                status === 'incomplete'
                  ? 'assistant.message.incomplete'
                  : 'assistant.message.failed',
              )}
            </Badge>
          </div>
        )}
      </div>
    </div>
  );
}
