import type { Id } from '../common/types.js';

export type AssistantMessageRole = 'user' | 'assistant';
export type AssistantMessageStatus = 'complete' | 'incomplete' | 'failed';

export type AssistantMessageDto = {
  id: Id;
  role: AssistantMessageRole;
  content: string;
  status: AssistantMessageStatus;
  createdAt: string;
};

export type AssistantSessionDto = {
  id: Id;
  skillId: string;
  messages: AssistantMessageDto[];
  createdAt: string;
  updatedAt: string;
};

export const MAX_ASSISTANT_MENTIONED_FILES = 20;

export type SendAssistantMessageRequest = {
  content: string;
  skillId: string;
  mentionedFileIds?: Id[];
  openFileId?: Id | null;
};

export type MaterializeStageDocumentRequest = {
  skillId: string;
  folderId?: Id | null;
  previousDocumentId?: Id | null;
};

export type GenerateDiagramCanvasRequest = {
  folderId?: Id | null;
  openFileId?: Id | null;
};

export type AssistantUsageDto = {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  limit: number;
  remaining: number;
  unlimited: boolean;
  periodStart: string;
  periodEnd: string;
};

export const ASSISTANT_USAGE_UNLIMITED_SENTINEL = Number.MAX_SAFE_INTEGER;

export const MAX_ASSISTANT_MESSAGE_LENGTH = 8_000;

export const DIAGRAM_GENERATION_INVALID_ERROR_CODE = 'DIAGRAM_GENERATION_INVALID' as const;

export const ASSISTANT_STREAM_EVENT_TEXT_DELTA = 'text_delta' as const;
export const ASSISTANT_STREAM_EVENT_COMPLETION = 'completion' as const;
export const ASSISTANT_STREAM_EVENT_ERROR = 'error' as const;
export const ASSISTANT_STREAM_EVENT_TRUNCATION_NOTICE = 'truncation_notice' as const;

export type AssistantTextDeltaEvent = {
  type: typeof ASSISTANT_STREAM_EVENT_TEXT_DELTA;
  delta: string;
};

export type AssistantCompletionEvent = {
  type: typeof ASSISTANT_STREAM_EVENT_COMPLETION;
  messageId: Id;
  usage: AssistantUsageDto;
};

export type AssistantErrorEvent = {
  type: typeof ASSISTANT_STREAM_EVENT_ERROR;
  message: string;
};

export type AssistantTruncationNoticeEvent = {
  type: typeof ASSISTANT_STREAM_EVENT_TRUNCATION_NOTICE;
  message: string;
};

export type AssistantStreamEvent =
  | AssistantTextDeltaEvent
  | AssistantCompletionEvent
  | AssistantErrorEvent
  | AssistantTruncationNoticeEvent;
