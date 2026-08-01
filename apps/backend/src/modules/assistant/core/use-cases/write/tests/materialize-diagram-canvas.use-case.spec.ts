import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import type { AssistantMessage, AssistantSession, AssistantUsage } from '@prisma/client';

import type { FileWithContentDto, SystemDesignDiagramIr } from '@mellon/shared';

import type { LlmRequest } from '../../../../../../llm/types';
import type { AssistantSessionWithMessages } from '../../../../types';
import {
  materializeDiagramCanvasUseCase,
  type MaterializeDiagramCanvasDeps,
  type MaterializeDiagramCanvasInput,
} from '../materialize-diagram-canvas.use-case';

const AUGUST_PERIOD_START = new Date('2026-08-01T00:00:00.000Z');
const FREE_PLAN_LIMIT = 300_000;

const VALID_IR: SystemDesignDiagramIr = {
  type: 'system-design',
  title: 'API and Postgres',
  components: [
    { id: 'api', component: 'service', label: 'API' },
    { id: 'db', component: 'database', label: 'Postgres' },
  ],
  connections: [{ from: 'api', to: 'db' }],
  layout: [
    { id: 'api', column: 0, row: 0 },
    { id: 'db', column: 1, row: 0 },
  ],
};

const INVALID_IR = {
  type: 'system-design',
  title: 'Broken diagram',
  components: [{ id: 'api', component: 'service', label: 'API' }],
  connections: [{ from: 'api', to: 'missing' }],
  layout: [{ id: 'api', column: 0, row: 0 }],
};

function makeSession(
  overrides: Partial<AssistantSessionWithMessages> = {},
): AssistantSessionWithMessages {
  const base: AssistantSession = {
    id: 'session-1',
    workspaceId: 'workspace-1',
    userId: 'user-1',
    skillId: 'diagram',
    mentionedFileIds: [],
    generationStartedAt: null,
    createdAt: AUGUST_PERIOD_START,
    updatedAt: AUGUST_PERIOD_START,
  };
  return { ...base, messages: [], ...overrides };
}

function makeMessage(
  overrides: Partial<AssistantMessage> & Pick<AssistantMessage, 'role' | 'content'>,
): AssistantMessage {
  return {
    id: 'message-1',
    sessionId: 'session-1',
    status: 'COMPLETE',
    createdAt: AUGUST_PERIOD_START,
    ...overrides,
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

const createdFile: FileWithContentDto = {
  id: 'file-1',
  name: 'API and Postgres.canvas',
  type: 'CANVAS',
  folderId: null,
  sortOrder: 0,
  contentVersion: 1,
  createdAt: '2026-08-05T12:00:00.000Z',
  updatedAt: '2026-08-05T12:00:00.000Z',
  content: { elements: [], appState: {}, files: {} },
};

async function* textStream(text: string) {
  await Promise.resolve();
  yield { type: 'delta' as const, text };
  yield {
    type: 'usage' as const,
    usage: { inputTokens: 20, outputTokens: 12, source: 'reported' as const },
  };
}

function makeDeps(
  responses: string[],
  overrides: Partial<MaterializeDiagramCanvasDeps> = {},
): {
  deps: MaterializeDiagramCanvasDeps;
  requests: LlmRequest[];
} {
  let call = 0;
  const requests: LlmRequest[] = [];

  const deps: MaterializeDiagramCanvasDeps = {
    repository: {
      findOrCreateSession: jest.fn().mockResolvedValue(
        makeSession({
          messages: [
            makeMessage({
              id: 'm1',
              role: 'USER',
              content: 'Architecture: API talking to Postgres',
            }),
            makeMessage({
              id: 'm2',
              role: 'ASSISTANT',
              content: 'I can generate a diagram for that stack.',
            }),
          ],
        }),
      ),
      tryAcquireLock: jest.fn().mockResolvedValue(true),
      releaseLock: jest.fn().mockResolvedValue(undefined),
      findUsageForPeriod: jest.fn().mockResolvedValue(makeUsageRow()),
      incrementUsage: jest
        .fn()
        .mockResolvedValue(makeUsageRow({ inputTokens: 30, outputTokens: 17 })),
      createMessage: jest.fn().mockResolvedValue(
        makeMessage({
          id: 'notice-1',
          role: 'ASSISTANT',
          content: 'Created API and Postgres.canvas in the workspace root.',
        }),
      ),
    },
    llmProvider: {
      stream: (request: LlmRequest) => {
        requests.push(request);
        const text = responses[call] ?? '';
        call += 1;
        return textStream(text);
      },
    },
    createFile: jest.fn().mockResolvedValue(createdFile),
    listSiblingNames: jest.fn().mockResolvedValue([]),
    findOwnerPlan: jest.fn().mockResolvedValue('FREE'),
    findFilesByIds: jest.fn().mockResolvedValue([]),
    resolveModel: () => 'test-model',
    now: () => new Date('2026-08-05T12:00:00.000Z'),
    ...overrides,
  };

  return { deps, requests };
}

const baseInput: MaterializeDiagramCanvasInput = {
  workspaceId: 'workspace-1',
  userId: 'user-1',
  locale: 'en',
  folderId: null,
  openFileId: null,
  signal: new AbortController().signal,
};

describe('materializeDiagramCanvasUseCase', () => {
  it('creates a canvas file with generated elements on success', async () => {
    const { deps, requests } = makeDeps([JSON.stringify(VALID_IR)]);

    const file = await materializeDiagramCanvasUseCase(deps, baseInput);

    expect(file).toEqual(createdFile);
    expect(deps.createFile).toHaveBeenCalledTimes(1);
    const createArg = jest.mocked(deps.createFile).mock.calls[0][0];
    expect(createArg.type).toBe('CANVAS');
    expect(createArg.name).toBe('API and Postgres.canvas');
    const appState = createArg.content.appState as {
      selectedElementIds?: Record<string, true>;
    };
    expect(appState.selectedElementIds).toBeDefined();
    expect(Object.keys(appState.selectedElementIds ?? {}).length).toBeGreaterThan(0);
    expect(createArg.content.files).toEqual({});
    expect(Array.isArray(createArg.content.elements)).toBe(true);
    expect(createArg.content.elements.length).toBeGreaterThan(0);
    expect(requests.length).toBeGreaterThanOrEqual(1);
    expect(deps.repository.createMessage).toHaveBeenCalledWith({
      sessionId: 'session-1',
      role: 'ASSISTANT',
      content: 'Created API and Postgres.canvas in the workspace root.',
      status: 'COMPLETE',
    });
    expect(deps.repository.incrementUsage).toHaveBeenCalledWith(
      'workspace-1',
      AUGUST_PERIOD_START,
      20,
      12,
    );
    expect(deps.repository.releaseLock).toHaveBeenCalledWith('session-1');
  });

  it('does not create a canvas when both IR attempts fail', async () => {
    const { deps } = makeDeps([JSON.stringify(INVALID_IR), JSON.stringify(INVALID_IR)]);

    await expect(materializeDiagramCanvasUseCase(deps, baseInput)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(deps.createFile).not.toHaveBeenCalled();
    expect(deps.repository.incrementUsage).toHaveBeenCalledWith(
      'workspace-1',
      AUGUST_PERIOD_START,
      40,
      24,
    );
    expect(deps.repository.releaseLock).toHaveBeenCalledWith('session-1');
  });

  it('rejects an empty session before calling the LLM', async () => {
    const { deps, requests } = makeDeps([JSON.stringify(VALID_IR)], {
      repository: {
        ...makeDeps([]).deps.repository,
        findOrCreateSession: jest.fn().mockResolvedValue(makeSession({ messages: [] })),
        tryAcquireLock: jest.fn(),
        releaseLock: jest.fn(),
        incrementUsage: jest.fn(),
      },
    });

    await expect(materializeDiagramCanvasUseCase(deps, baseInput)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(deps.createFile).not.toHaveBeenCalled();
    expect(requests).toHaveLength(0);
    expect(deps.repository.tryAcquireLock).not.toHaveBeenCalled();
  });

  it('throws conflict when the generation lock is held', async () => {
    const { deps } = makeDeps([JSON.stringify(VALID_IR)], {
      repository: {
        ...makeDeps([]).deps.repository,
        findOrCreateSession: jest.fn().mockResolvedValue(
          makeSession({
            messages: [makeMessage({ id: 'm1', role: 'USER', content: 'draw it' })],
          }),
        ),
        tryAcquireLock: jest.fn().mockResolvedValue(false),
        releaseLock: jest.fn(),
        incrementUsage: jest.fn(),
      },
    });

    await expect(materializeDiagramCanvasUseCase(deps, baseInput)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(deps.createFile).not.toHaveBeenCalled();
  });

  it('throws when the monthly token quota is exhausted', async () => {
    const { deps } = makeDeps([JSON.stringify(VALID_IR)], {
      repository: {
        ...makeDeps([]).deps.repository,
        findOrCreateSession: jest.fn(),
        tryAcquireLock: jest.fn(),
        releaseLock: jest.fn(),
        findUsageForPeriod: jest
          .fn()
          .mockResolvedValue(makeUsageRow({ inputTokens: FREE_PLAN_LIMIT, outputTokens: 0 })),
        incrementUsage: jest.fn(),
      },
    });

    await expect(materializeDiagramCanvasUseCase(deps, baseInput)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(deps.createFile).not.toHaveBeenCalled();
  });
});
