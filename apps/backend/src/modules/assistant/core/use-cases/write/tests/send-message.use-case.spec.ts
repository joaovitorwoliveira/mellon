import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import type { AssistantMessage, AssistantSession, AssistantUsage } from '@prisma/client';

import type { AssistantSessionWithMessages, CreateAssistantMessageInput } from '../../../../types';
import {
  sendMessageUseCase,
  type SendMessageDeps,
  type SendMessageInput,
} from '../send-message.use-case';

const JULY_PERIOD_START = new Date('2026-07-01T00:00:00.000Z');
const AUGUST_PERIOD_START = new Date('2026-08-01T00:00:00.000Z');
const FREE_PLAN_LIMIT = 1_000_000;

function makeSession(
  overrides: Partial<AssistantSessionWithMessages> = {},
): AssistantSessionWithMessages {
  const base: AssistantSession = {
    id: 'session-1',
    workspaceId: 'workspace-1',
    userId: 'user-1',
    skillId: 'brainstorm',
    mentionedFileIds: [],
    generationStartedAt: null,
    createdAt: JULY_PERIOD_START,
    updatedAt: JULY_PERIOD_START,
  };
  return { ...base, messages: [], ...overrides };
}

function makeMessageRow(input: CreateAssistantMessageInput): AssistantMessage {
  return {
    id: 'message-1',
    sessionId: input.sessionId,
    role: input.role,
    content: input.content,
    status: input.status,
    createdAt: JULY_PERIOD_START,
  };
}

function makeUsageRow(overrides: Partial<AssistantUsage> = {}): AssistantUsage {
  return {
    id: 'usage-1',
    workspaceId: 'workspace-1',
    periodStart: AUGUST_PERIOD_START,
    inputTokens: 10,
    outputTokens: 5,
    createdAt: AUGUST_PERIOD_START,
    updatedAt: AUGUST_PERIOD_START,
    ...overrides,
  };
}

async function* fakeStream() {
  await Promise.resolve();
  yield { type: 'delta' as const, text: 'hi there' };
  yield {
    type: 'usage' as const,
    usage: { inputTokens: 10, outputTokens: 5, source: 'reported' as const },
  };
}

function makeDeps(overrides: Partial<SendMessageDeps> = {}): SendMessageDeps {
  return {
    repository: {
      findOrCreateSession: jest.fn().mockResolvedValue(makeSession()),
      updateSessionSkill: jest.fn().mockResolvedValue(undefined),
      updateSessionMentionedFileIds: jest.fn().mockResolvedValue(undefined),
      tryAcquireLock: jest.fn().mockResolvedValue(true),
      releaseLock: jest.fn().mockResolvedValue(undefined),
      createMessage: jest
        .fn()
        .mockImplementation((input: CreateAssistantMessageInput) =>
          Promise.resolve(makeMessageRow(input)),
        ),
      findUsageForPeriod: jest.fn().mockResolvedValue(null),
      incrementUsage: jest.fn().mockResolvedValue(makeUsageRow()),
    },
    llmProvider: { stream: jest.fn().mockImplementation(() => fakeStream()) },
    findOwnerPlan: jest.fn().mockResolvedValue('FREE'),
    resolveModel: jest.fn().mockReturnValue('kimi-k2.6'),
    findFilesByIds: jest.fn().mockResolvedValue([]),
    now: () => new Date('2026-08-05T12:00:00.000Z'),
    ...overrides,
  };
}

const baseInput: SendMessageInput = {
  workspaceId: 'workspace-1',
  userId: 'user-1',
  content: 'hello',
  skillId: 'brainstorm',
  locale: 'en',
  signal: new AbortController().signal,
};

async function collect<T>(gen: AsyncGenerator<T>): Promise<T[]> {
  const events: T[] = [];
  for await (const event of gen) events.push(event);
  return events;
}

describe('sendMessageUseCase', () => {
  it('rejects an unknown skill id before touching quota or the lock', async () => {
    const deps = makeDeps();
    const gen = sendMessageUseCase(deps, { ...baseInput, skillId: 'not-a-real-skill' });

    await expect(gen.next()).rejects.toBeInstanceOf(BadRequestException);
    expect(deps.findOwnerPlan).not.toHaveBeenCalled();
    expect(deps.repository.tryAcquireLock).not.toHaveBeenCalled();
  });

  it('rejects when the workspace has exhausted its quota for the current period', async () => {
    const deps = makeDeps({
      repository: {
        ...makeDeps().repository,
        findUsageForPeriod: jest.fn().mockResolvedValue(
          makeUsageRow({
            periodStart: AUGUST_PERIOD_START,
            inputTokens: FREE_PLAN_LIMIT,
            outputTokens: 0,
          }),
        ),
      },
    });

    const gen = sendMessageUseCase(deps, baseInput);

    await expect(gen.next()).rejects.toBeInstanceOf(ForbiddenException);
    expect(deps.repository.tryAcquireLock).not.toHaveBeenCalled();
  });

  it('rolls the quota over at a UTC month boundary, ignoring a maxed-out prior period', async () => {
    const findUsageForPeriod = jest
      .fn()
      .mockImplementation((_workspaceId: string, periodStart: Date) => {
        if (periodStart.getTime() === JULY_PERIOD_START.getTime()) {
          return Promise.resolve(
            makeUsageRow({ periodStart: JULY_PERIOD_START, inputTokens: FREE_PLAN_LIMIT }),
          );
        }
        return Promise.resolve(null);
      });
    const deps = makeDeps({
      repository: { ...makeDeps().repository, findUsageForPeriod },
      now: () => new Date('2026-08-05T12:00:00.000Z'),
    });

    const events = await collect(sendMessageUseCase(deps, baseInput));

    expect(findUsageForPeriod).toHaveBeenCalledWith('workspace-1', AUGUST_PERIOD_START);
    expect(events).toEqual(
      expect.arrayContaining([expect.objectContaining({ type: 'completion' })]),
    );
  });

  it('rejects a second turn while a generation is already in progress', async () => {
    const deps = makeDeps({
      repository: { ...makeDeps().repository, tryAcquireLock: jest.fn().mockResolvedValue(false) },
    });

    const gen = sendMessageUseCase(deps, baseInput);

    await expect(gen.next()).rejects.toBeInstanceOf(ConflictException);
    expect(deps.repository.createMessage).not.toHaveBeenCalled();
  });

  it('debits reported usage when the stream ends with no assistant text', async () => {
    async function* emptyAbortStream() {
      await Promise.resolve();
      yield {
        type: 'usage' as const,
        usage: { inputTokens: 40, outputTokens: 0, source: 'estimated' as const },
      };
    }

    const incrementUsage = jest
      .fn()
      .mockResolvedValue(makeUsageRow({ inputTokens: 40, outputTokens: 0 }));
    const deps = makeDeps({
      repository: { ...makeDeps().repository, incrementUsage },
      llmProvider: { stream: jest.fn().mockImplementation(() => emptyAbortStream()) },
    });

    const events = await collect(sendMessageUseCase(deps, baseInput));

    expect(events).toEqual([]);
    expect(incrementUsage).toHaveBeenCalledWith('workspace-1', AUGUST_PERIOD_START, 40, 0);
    expect(deps.repository.createMessage).toHaveBeenCalledTimes(1);
    expect(deps.repository.createMessage).toHaveBeenCalledWith(
      expect.objectContaining({ role: 'USER' }),
    );
  });

  it('persists newly mentioned file ids on the session and loads only those plus the open file', async () => {
    const findFilesByIds = jest.fn().mockResolvedValue([
      {
        id: 'file-prior',
        name: 'prior.md',
        type: 'MARKDOWN',
        content: { markdown: 'prior body' },
      },
      {
        id: 'file-new',
        name: 'new.md',
        type: 'MARKDOWN',
        content: { markdown: 'new body' },
      },
      {
        id: 'file-open',
        name: 'open.md',
        type: 'MARKDOWN',
        content: { markdown: 'open body' },
      },
    ]);
    const updateSessionMentionedFileIds = jest.fn().mockResolvedValue(undefined);
    const stream = jest.fn().mockImplementation(() => fakeStream());
    const deps = makeDeps({
      repository: {
        ...makeDeps().repository,
        findOrCreateSession: jest
          .fn()
          .mockResolvedValue(makeSession({ mentionedFileIds: ['file-prior'] })),
        updateSessionMentionedFileIds,
      },
      findFilesByIds,
      llmProvider: { stream },
    });

    await collect(
      sendMessageUseCase(deps, {
        ...baseInput,
        mentionedFileIds: ['file-new'],
        openFileId: 'file-open',
      }),
    );

    expect(updateSessionMentionedFileIds).toHaveBeenCalledWith('session-1', [
      'file-prior',
      'file-new',
    ]);
    expect(findFilesByIds).toHaveBeenCalledWith('workspace-1', [
      'file-prior',
      'file-new',
      'file-open',
    ]);
    expect(stream).toHaveBeenCalled();
  });

  it('reloads previously mentioned files on later turns without requiring them again', async () => {
    const findFilesByIds = jest.fn().mockResolvedValue([
      {
        id: 'file-prior',
        name: 'prior.md',
        type: 'MARKDOWN',
        content: { markdown: 'prior body' },
      },
    ]);
    const updateSessionMentionedFileIds = jest.fn().mockResolvedValue(undefined);
    const deps = makeDeps({
      repository: {
        ...makeDeps().repository,
        findOrCreateSession: jest
          .fn()
          .mockResolvedValue(makeSession({ mentionedFileIds: ['file-prior'] })),
        updateSessionMentionedFileIds,
      },
      findFilesByIds,
    });

    await collect(sendMessageUseCase(deps, baseInput));

    expect(updateSessionMentionedFileIds).not.toHaveBeenCalled();
    expect(findFilesByIds).toHaveBeenCalledWith('workspace-1', ['file-prior']);
  });
});
