import type { AssistantMessage, AssistantSession, AssistantUsage } from '@prisma/client';

export type AssistantSessionWithMessages = AssistantSession & { messages: AssistantMessage[] };

export type CreateAssistantMessageInput = {
  sessionId: string;
  role: AssistantMessage['role'];
  content: string;
  status: AssistantMessage['status'];
};

export type AssistantRepositoryContract = {
  findOrCreateSession(
    workspaceId: string,
    userId: string,
    defaultSkillId: string,
  ): Promise<AssistantSessionWithMessages>;
  updateSessionSkill(sessionId: string, skillId: string): Promise<void>;
  updateSessionMentionedFileIds(sessionId: string, mentionedFileIds: string[]): Promise<void>;
  deleteSession(workspaceId: string, userId: string): Promise<void>;
  tryAcquireLock(sessionId: string, staleBefore: Date): Promise<boolean>;
  releaseLock(sessionId: string): Promise<void>;
  createMessage(input: CreateAssistantMessageInput): Promise<AssistantMessage>;
  findUsageForPeriod(workspaceId: string, periodStart: Date): Promise<AssistantUsage | null>;
  incrementUsage(
    workspaceId: string,
    periodStart: Date,
    inputTokens: number,
    outputTokens: number,
  ): Promise<AssistantUsage>;
};
