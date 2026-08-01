import { useEffect, useMemo, useRef } from 'react';

import type { AssistantMessageDto } from '@mellon/shared';

import { useTranslation } from '@/common/i18n';

import { useCyclingLabel } from '../hooks/use-cycling-label';
import { AssistantMessageBubble } from './AssistantMessageBubble';

type AssistantMessageListProps = {
  messages: AssistantMessageDto[];
  streamingText: string;
  isStreaming: boolean;
};

export function AssistantMessageList({
  messages,
  streamingText,
  isStreaming,
}: AssistantMessageListProps) {
  const { t } = useTranslation();
  const bottomRef = useRef<HTMLDivElement>(null);

  const thinkingLabels = useMemo(
    () => [
      t('assistant.activity.thinking'),
      t('assistant.activity.reading'),
      t('assistant.activity.drafting'),
    ],
    [t],
  );
  const activityLabel = useCyclingLabel(thinkingLabels, isStreaming && streamingText.length === 0);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end' });
  }, [messages, streamingText, activityLabel]);

  if (messages.length === 0 && !isStreaming) {
    return (
      <div className="flex flex-1 items-center justify-center px-6 text-center text-[12.5px] text-text-muted">
        {t('assistant.empty.description')}
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-3 py-4">
      {messages.map((message) => (
        <AssistantMessageBubble
          key={message.id}
          role={message.role}
          content={message.content}
          status={message.status}
        />
      ))}
      {isStreaming && (
        <AssistantMessageBubble
          role="assistant"
          content={streamingText}
          pending
          activityLabel={activityLabel}
        />
      )}
      <div ref={bottomRef} />
    </div>
  );
}
