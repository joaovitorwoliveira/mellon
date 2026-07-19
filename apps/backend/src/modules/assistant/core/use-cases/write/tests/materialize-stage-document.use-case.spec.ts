import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import type { AssistantMessage, AssistantSession, AssistantUsage } from '@prisma/client';

import { MELLON_FILE_LINK_SCHEME, type FileWithContentDto } from '@mellon/shared';

import type { AssistantSessionWithMessages } from '../../../../types';
import {
  materializeStageDocumentUseCase,
  type MaterializeStageDocumentDeps,
  type MaterializeStageDocumentInput,
} from '../materialize-stage-document.use-case';

const AUGUST_PERIOD_START = new Date('2026-08-01T00:00:00.000Z');
const FREE_PLAN_LIMIT = 1_000_000;

const PREVIOUS_DOCUMENT_ID = '8cd64413-32a7-43a4-a6f6-ef94a7e4de5d';
const PREVIOUS_DOCUMENT_NAME = 'Brainstorm.md';
const PREVIOUS_DOCUMENT_BODY =
  'Unique prior-stage prose that must inform synthesis but must not be copied into the new document.';
const PREVIOUS_WIKILINK = `[${PREVIOUS_DOCUMENT_NAME}](${MELLON_FILE_LINK_SCHEME}${PREVIOUS_DOCUMENT_ID})`;

const SYNTHESIZED_PROSE = 'The idea is a planning workspace where conversations become documents.';

const SPEC_SYNTHESIS = `# Planning workspace kickoff

## Problem

Users lose stage conclusions when the chat closes.

## Solution

Materialize each stage into a real markdown document.

## User stories

1. As a user, I want to write the conversation to a document, so that thinking is not lost.

## Decisions

Synthesis is one LLM pass; stage advance stays UI-gated.

## Out of scope

Guided handoff and doc chaining.

## Open questions

Where should the file land in the tree?`;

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
  name: 'Brainstorm.md',
  type: 'MARKDOWN',
  folderId: null,
  sortOrder: 0,
  contentVersion: 1,
  createdAt: '2026-08-05T12:00:00.000Z',
  updatedAt: '2026-08-05T12:00:00.000Z',
  content: { markdown: SYNTHESIZED_PROSE },
};

async function* fakeStream(text: string) {
  await Promise.resolve();
  yield { type: 'delta' as const, text };
  yield {
    type: 'usage' as const,
    usage: { inputTokens: 20, outputTokens: 12, source: 'reported' as const },
  };
}

function makeDeps(
  overrides: Partial<MaterializeStageDocumentDeps> = {},
): MaterializeStageDocumentDeps {
  const session = makeSession({
    messages: [
      makeMessage({ id: 'm1', role: 'USER', content: 'I want a planning tool' }),
      makeMessage({
        id: 'm2',
        role: 'ASSISTANT',
        content: 'Who is this for — your team, customers, or yourself?',
      }),
      makeMessage({ id: 'm3', role: 'USER', content: 'My own team' }),
    ],
  });

  return {
    repository: {
      findOrCreateSession: jest.fn().mockResolvedValue(session),
      tryAcquireLock: jest.fn().mockResolvedValue(true),
      releaseLock: jest.fn().mockResolvedValue(undefined),
      findUsageForPeriod: jest.fn().mockResolvedValue(null),
      incrementUsage: jest.fn().mockResolvedValue(makeUsageRow()),
      createMessage: jest.fn().mockResolvedValue(
        makeMessage({
          id: 'notice-1',
          role: 'ASSISTANT',
          content: 'Created Brainstorm.md in the workspace root.',
        }),
      ),
    },
    llmProvider: {
      stream: jest.fn().mockImplementation(() => fakeStream(SYNTHESIZED_PROSE)),
    },
    createFile: jest.fn().mockResolvedValue(createdFile),
    listSiblingNames: jest.fn().mockResolvedValue([]),
    findOwnerPlan: jest.fn().mockResolvedValue('FREE'),
    resolveModel: jest.fn().mockReturnValue('kimi-k2.6'),
    now: () => new Date('2026-08-05T12:00:00.000Z'),
    ...overrides,
  };
}

const baseInput: MaterializeStageDocumentInput = {
  workspaceId: 'workspace-1',
  userId: 'user-1',
  skillId: 'brainstorm',
  locale: 'en',
  folderId: null,
  signal: new AbortController().signal,
};

describe('materializeStageDocumentUseCase', () => {
  it('creates a markdown file with synthesized prose from the LLM, not a chat transcript', async () => {
    const deps = makeDeps();

    const result = await materializeStageDocumentUseCase(deps, baseInput);

    expect(result).toEqual(createdFile);
    expect(deps.createFile).toHaveBeenCalledTimes(1);
    expect(deps.createFile).toHaveBeenCalledWith({
      workspaceId: 'workspace-1',
      createdById: 'user-1',
      name: 'Brainstorm.md',
      type: 'MARKDOWN',
      folderId: null,
      content: { markdown: SYNTHESIZED_PROSE },
    });

    const createArg = jest.mocked(deps.createFile).mock.calls[0][0];
    expect(createArg.content.markdown).not.toContain('I want a planning tool');
    expect(createArg.content.markdown).not.toContain('Who is this for');
    expect(deps.repository.createMessage).toHaveBeenCalledWith({
      sessionId: 'session-1',
      role: 'ASSISTANT',
      content: 'Created Brainstorm.md in the workspace root.',
      status: 'COMPLETE',
    });
    expect(deps.repository.incrementUsage).toHaveBeenCalled();
    expect(deps.repository.releaseLock).toHaveBeenCalledWith('session-1');
  });

  it('creates the file in the requested folder', async () => {
    const deps = makeDeps({
      createFile: jest.fn().mockResolvedValue({ ...createdFile, folderId: 'folder-1' }),
    });

    await materializeStageDocumentUseCase(deps, { ...baseInput, folderId: 'folder-1' });

    expect(deps.listSiblingNames).toHaveBeenCalledWith('workspace-1', 'folder-1');
    expect(deps.createFile).toHaveBeenCalledWith(expect.objectContaining({ folderId: 'folder-1' }));
    expect(deps.repository.createMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        content: 'Created Brainstorm.md in the selected folder.',
      }),
    );
  });

  it('for the Spec stage, persists the synthesized six-section document from the LLM', async () => {
    const deps = makeDeps({
      llmProvider: {
        stream: jest.fn().mockImplementation(() => fakeStream(SPEC_SYNTHESIS)),
      },
      createFile: jest.fn().mockResolvedValue({
        ...createdFile,
        name: 'Planning workspace kickoff.md',
        content: { markdown: SPEC_SYNTHESIS },
      }),
    });

    await materializeStageDocumentUseCase(deps, { ...baseInput, skillId: 'spec' });

    expect(deps.createFile).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Planning workspace kickoff.md',
        content: { markdown: SPEC_SYNTHESIS },
      }),
    );
    const createArg = jest.mocked(deps.createFile).mock.calls[0][0];
    for (const heading of [
      '# Planning workspace kickoff',
      '## Problem',
      '## Solution',
      '## User stories',
      '## Decisions',
      '## Out of scope',
      '## Open questions',
    ]) {
      expect(createArg.content.markdown).toContain(heading);
    }
  });

  it('rejects an empty conversation before calling the LLM or creating a file', async () => {
    const deps = makeDeps({
      repository: {
        ...makeDeps().repository,
        findOrCreateSession: jest.fn().mockResolvedValue(makeSession({ messages: [] })),
      },
    });

    await expect(materializeStageDocumentUseCase(deps, baseInput)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(deps.llmProvider.stream).not.toHaveBeenCalled();
    expect(deps.createFile).not.toHaveBeenCalled();
    expect(deps.repository.tryAcquireLock).not.toHaveBeenCalled();
  });

  it('rejects an unknown skill id before touching quota or the lock', async () => {
    const deps = makeDeps();

    await expect(
      materializeStageDocumentUseCase(deps, { ...baseInput, skillId: 'not-a-real-skill' }),
    ).rejects.toBeInstanceOf(BadRequestException);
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

    await expect(materializeStageDocumentUseCase(deps, baseInput)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(deps.repository.tryAcquireLock).not.toHaveBeenCalled();
  });

  it('rejects when a generation lock is already held', async () => {
    const deps = makeDeps({
      repository: {
        ...makeDeps().repository,
        tryAcquireLock: jest.fn().mockResolvedValue(false),
      },
    });

    await expect(materializeStageDocumentUseCase(deps, baseInput)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(deps.llmProvider.stream).not.toHaveBeenCalled();
    expect(deps.createFile).not.toHaveBeenCalled();
  });

  it('names the file from the leading H1 when the synthesis includes one', async () => {
    const titled = '# Prayer journal idea\n\nAudience is solo users.';
    const deps = makeDeps({
      llmProvider: {
        stream: jest.fn().mockImplementation(() => fakeStream(titled)),
      },
      createFile: jest.fn().mockResolvedValue({
        ...createdFile,
        name: 'Prayer journal idea.md',
        content: { markdown: titled },
      }),
    });

    await materializeStageDocumentUseCase(deps, baseInput);

    expect(deps.createFile).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Prayer journal idea.md' }),
    );
  });

  it('picks a non-colliding file name when the default stem already exists', async () => {
    const deps = makeDeps({
      listSiblingNames: jest.fn().mockResolvedValue(['Brainstorm.md']),
    });

    await materializeStageDocumentUseCase(deps, baseInput);

    expect(deps.createFile).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Brainstorm 2.md' }),
    );
  });

  it('passes previous document content into synthesis and writes a wikilink, never a copy', async () => {
    const deps = makeDeps();

    await materializeStageDocumentUseCase(deps, {
      ...baseInput,
      skillId: 'grill',
      previousDocument: {
        id: PREVIOUS_DOCUMENT_ID,
        name: PREVIOUS_DOCUMENT_NAME,
        content: PREVIOUS_DOCUMENT_BODY,
      },
    });

    const streamArg = jest.mocked(deps.llmProvider.stream).mock.calls[0][0];
    expect(streamArg.messages[0]?.content).toContain(PREVIOUS_DOCUMENT_BODY);

    const createArg = jest.mocked(deps.createFile).mock.calls[0][0];
    expect(createArg.content.markdown).toContain(PREVIOUS_WIKILINK);
    expect(createArg.content.markdown).toContain(SYNTHESIZED_PROSE);
    expect(createArg.content.markdown).not.toContain(PREVIOUS_DOCUMENT_BODY);
    expect(deps.repository).not.toHaveProperty('updateSessionSkill');
  });

  it('materializes without a wikilink when no previous stage document is provided', async () => {
    const deps = makeDeps();

    await materializeStageDocumentUseCase(deps, baseInput);

    const streamArg = jest.mocked(deps.llmProvider.stream).mock.calls[0][0];
    expect(streamArg.messages[0]?.content).not.toContain('Previous stage document');

    const createArg = jest.mocked(deps.createFile).mock.calls[0][0];
    expect(createArg.content.markdown).toBe(SYNTHESIZED_PROSE);
    expect(createArg.content.markdown).not.toContain(MELLON_FILE_LINK_SCHEME);
  });
});
