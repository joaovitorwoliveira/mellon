import { Injectable } from '@nestjs/common';
import { Prisma, type AssistantMessage, type AssistantUsage } from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';
import type {
  AssistantRepositoryContract,
  AssistantSessionWithMessages,
  CreateAssistantMessageInput,
} from './types';

@Injectable()
export class AssistantRepository implements AssistantRepositoryContract {
  constructor(private readonly prisma: PrismaService) {}

  findOrCreateSession(
    workspaceId: string,
    userId: string,
    defaultSkillId: string,
  ): Promise<AssistantSessionWithMessages> {
    return this.prisma.assistantSession.upsert({
      where: { workspaceId_userId: { workspaceId, userId } },
      create: { workspaceId, userId, skillId: defaultSkillId },
      update: {},
      include: { messages: { orderBy: { createdAt: 'asc' } } },
    });
  }

  async updateSessionSkill(sessionId: string, skillId: string): Promise<void> {
    await this.prisma.assistantSession.update({ where: { id: sessionId }, data: { skillId } });
  }

  async updateSessionMentionedFileIds(
    sessionId: string,
    mentionedFileIds: string[],
  ): Promise<void> {
    await this.prisma.assistantSession.update({
      where: { id: sessionId },
      data: { mentionedFileIds },
    });
  }

  async deleteSession(workspaceId: string, userId: string): Promise<void> {
    await this.prisma.assistantSession.deleteMany({ where: { workspaceId, userId } });
  }

  async tryAcquireLock(sessionId: string, staleBefore: Date): Promise<boolean> {
    const rows = await this.prisma.$queryRaw<{ id: string }[]>(Prisma.sql`
      UPDATE "AssistantSession"
      SET "generationStartedAt" = now()
      WHERE id = ${sessionId}::uuid
        AND ("generationStartedAt" IS NULL OR "generationStartedAt" < ${staleBefore})
      RETURNING id
    `);
    return rows.length > 0;
  }

  async releaseLock(sessionId: string): Promise<void> {
    await this.prisma.assistantSession.update({
      where: { id: sessionId },
      data: { generationStartedAt: null },
    });
  }

  createMessage(input: CreateAssistantMessageInput): Promise<AssistantMessage> {
    return this.prisma.assistantMessage.create({
      data: {
        sessionId: input.sessionId,
        role: input.role,
        content: input.content,
        status: input.status,
      },
    });
  }

  findUsageForPeriod(workspaceId: string, periodStart: Date): Promise<AssistantUsage | null> {
    return this.prisma.assistantUsage.findUnique({
      where: { workspaceId_periodStart: { workspaceId, periodStart } },
    });
  }

  incrementUsage(
    workspaceId: string,
    periodStart: Date,
    inputTokens: number,
    outputTokens: number,
  ): Promise<AssistantUsage> {
    return this.prisma.assistantUsage.upsert({
      where: { workspaceId_periodStart: { workspaceId, periodStart } },
      create: { workspaceId, periodStart, inputTokens, outputTokens },
      update: {
        inputTokens: { increment: inputTokens },
        outputTokens: { increment: outputTokens },
      },
    });
  }
}
