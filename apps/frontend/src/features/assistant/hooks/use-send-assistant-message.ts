import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';

import {
  ASSISTANT_STREAM_EVENT_ERROR,
  ASSISTANT_STREAM_EVENT_TRUNCATION_NOTICE,
  type SendAssistantMessageRequest,
} from '@mellon/shared';

import { ApiError, isPlanLimitError } from '@/common/api/client';
import { useErrorMessage } from '@/common/hooks/use-error-message';
import { formatDate, useTranslation } from '@/common/i18n';
import { useActiveWorkspace } from '@/features/workspaces/store/active-workspace.store';

import { streamAssistantMessage } from '../api/assistant.api';
import { accumulateAssistantText, parseAssistantStreamEvents } from '../utils/sse-stream';
import {
  assistantSessionQueryKey,
  assistantUsageQueryKey,
  useAssistantUsage,
} from './use-assistant-session';

const CONFLICT_STATUS = 409;
const QUOTA_RESET_DATE_FORMAT: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' };

type AssistantSendState = {
  isStreaming: boolean;
  streamingText: string;
  errorMessage: string | null;
  truncationMessage: string | null;
};

const IDLE_STATE: AssistantSendState = {
  isStreaming: false,
  streamingText: '',
  errorMessage: null,
  truncationMessage: null,
};

function isAbortError(err: unknown): boolean {
  return err instanceof DOMException && err.name === 'AbortError';
}

export function useSendAssistantMessage() {
  const { t, locale } = useTranslation();
  const errorMessage = useErrorMessage();
  const qc = useQueryClient();
  const { activeWorkspaceId } = useActiveWorkspace();
  const { data: usage } = useAssistantUsage();

  const [state, setState] = useState<AssistantSendState>(IDLE_STATE);
  const controllerRef = useRef<AbortController | null>(null);
  const bufferRef = useRef('');

  useEffect(() => () => controllerRef.current?.abort(), []);

  const resolveRejection = useCallback(
    (err: unknown): string => {
      if (err instanceof ApiError && err.status === CONFLICT_STATUS) {
        return t('assistant.errors.conflict');
      }
      if (isPlanLimitError(err) && usage) {
        return t('assistant.errors.quotaExhausted', {
          date: formatDate(usage.periodEnd, locale, QUOTA_RESET_DATE_FORMAT),
        });
      }
      if (err instanceof ApiError) {
        return errorMessage(err) ?? t('errors.generic');
      }
      return t('assistant.errors.providerUnavailable');
    },
    [errorMessage, locale, t, usage],
  );

  const send = useCallback(
    async (input: SendAssistantMessageRequest) => {
      if (controllerRef.current) return;

      const controller = new AbortController();
      controllerRef.current = controller;
      bufferRef.current = '';
      setState({ ...IDLE_STATE, isStreaming: true });

      let streamStarted = false;
      let latestError: string | null = null;
      let latestTruncation: string | null = null;

      try {
        for await (const chunk of streamAssistantMessage(input, controller.signal)) {
          streamStarted = true;
          const { events, remainder } = parseAssistantStreamEvents(bufferRef.current, chunk);
          bufferRef.current = remainder;

          const textDelta = accumulateAssistantText(events);
          if (textDelta) {
            setState((s) => ({ ...s, streamingText: s.streamingText + textDelta }));
          }

          for (const event of events) {
            if (event.type === ASSISTANT_STREAM_EVENT_TRUNCATION_NOTICE) {
              latestTruncation = event.message;
            } else if (event.type === ASSISTANT_STREAM_EVENT_ERROR) {
              latestError = event.message;
            }
          }
        }
      } catch (err) {
        if (!isAbortError(err)) {
          latestError = streamStarted
            ? t('assistant.errors.connectionLost')
            : resolveRejection(err);
        }
      }

      controllerRef.current = null;

      if (streamStarted) {
        await Promise.all([
          qc.invalidateQueries({ queryKey: assistantSessionQueryKey(activeWorkspaceId) }),
          qc.invalidateQueries({ queryKey: assistantUsageQueryKey(activeWorkspaceId) }),
        ]);
      }

      setState({
        isStreaming: false,
        streamingText: '',
        errorMessage: latestError,
        truncationMessage: latestTruncation,
      });
    },
    [activeWorkspaceId, qc, resolveRejection, t],
  );

  const stop = useCallback(() => controllerRef.current?.abort(), []);

  return { ...state, send, stop };
}
