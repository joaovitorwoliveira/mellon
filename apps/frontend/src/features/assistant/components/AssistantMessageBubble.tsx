import type { AssistantMessageRole, AssistantMessageStatus } from '@mellon/shared';

import { Badge } from '@/common/components/ui';
import { useTranslation } from '@/common/i18n';

type AssistantMessageBubbleProps = {
  role: AssistantMessageRole;
  content: string;
  status?: AssistantMessageStatus;
  pending?: boolean;
};

export function AssistantMessageBubble({
  role,
  content,
  status = 'complete',
  pending = false,
}: AssistantMessageBubbleProps) {
  const { t } = useTranslation();
  const isUser = role === 'user';

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[88%] whitespace-pre-wrap rounded-lg px-3 py-2 text-[13px] leading-relaxed ${
          isUser
            ? 'bg-bg-elevated text-text-primary'
            : 'border border-border-subtle bg-bg-surface text-text-primary'
        }`}
      >
        {content.length > 0 ? (
          content
        ) : pending ? (
          <span className="text-text-muted">{t('assistant.message.thinking')}</span>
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
