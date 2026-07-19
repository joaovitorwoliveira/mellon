import {
  BadRequestException,
  ConflictException,
  ServiceUnavailableException,
} from '@nestjs/common';

import {
  canvasContentFromDiagramElements,
  DEFAULT_SKILL_ID,
  DIAGRAM_IR_GENERATION_SYSTEM_PROMPT,
  entitlementsForPlan,
  getSkill,
  maxLlmTokensPerMonthMessage,
  type CanvasContent,
  type FileWithContentDto,
  type Locale,
  type UserPlan,
} from '@mellon/shared';

import { estimateTokenCount } from '../../../../../common/helpers/estimate-tokens.helper';
import {
  resolvePlan,
  throwPlanLimitReached,
} from '../../../../../common/helpers/plan-limit.helper';
import type { LlmMessage, LlmProvider, LlmUsage } from '../../../../../llm/types';
import type { AssistantRepositoryContract } from '../../../types';
import {
  assemblePromptMessages,
  type PromptContextFile,
} from '../../helpers/assemble-prompt-messages.helper';
import { buildFileCreatedNotice } from '../../helpers/build-file-created-notice.helper';
import { uniqueGeneratedFileName } from '../../helpers/build-generated-file-name.helper';
import {
  buildPromptContextFiles,
  type LoadedWorkspaceFile,
} from '../../helpers/build-prompt-context-files.helper';
import { diagramTypeFallbackName } from '../../helpers/diagram-type-fallback-name.helper';
import {
  DIAGRAM_GENERATION_FAILURE_MESSAGE,
  generateDiagramUseCase,
} from '../../helpers/generate-diagram.helper';
import { getUtcMonthStart } from '../../helpers/usage-period.helper';
import { GENERATION_LOCK_TIMEOUT_MS } from './send-message.use-case';

const PROVIDER_UNAVAILABLE_MESSAGE =
  'The assistant is temporarily unavailable. Please try again in a moment.';
const EMPTY_SESSION_MESSAGE = 'There is nothing to generate a diagram from yet.';
const GENERATE_DIAGRAM_USER_CONTENT =
  'Generate the diagram IR for what was discussed above. Choose type "system-design" or "user-flow" as appropriate. Reply with IR JSON only.';

export type CreateDiagramCanvasFileInput = {
  workspaceId: string;
  createdById: string;
  name: string;
  type: 'CANVAS';
  folderId: string | null;
  content: CanvasContent;
};

export type MaterializeDiagramCanvasDeps = {
  repository: Pick<
    AssistantRepositoryContract,
    | 'findOrCreateSession'
    | 'tryAcquireLock'
    | 'releaseLock'
    | 'findUsageForPeriod'
    | 'incrementUsage'
    | 'createMessage'
  >;
  llmProvider: LlmProvider;
  createFile: (input: CreateDiagramCanvasFileInput) => Promise<FileWithContentDto>;
  listSiblingNames: (workspaceId: string, folderId: string | null) => Promise<string[]>;
  findOwnerPlan: (workspaceId: string) => Promise<UserPlan | null>;
  findFilesByIds: (workspaceId: string, ids: string[]) => Promise<LoadedWorkspaceFile[]>;
  resolveModel: (plan: UserPlan) => string;
  now: () => Date;
  logProviderError?: (message: string, error: unknown) => void;
};

export type MaterializeDiagramCanvasInput = {
  workspaceId: string;
  userId: string;
  locale: Locale;
  folderId?: string | null;
  openFileId?: string | null;
  signal: AbortSignal;
};

function estimateLocalUsage(
  systemPrompt: string,
  promptTexts: string[],
  outputText: string,
): LlmUsage {
  const inputText = [systemPrompt, ...promptTexts].join('\n');
  return {
    inputTokens: estimateTokenCount(inputText),
    outputTokens: estimateTokenCount(outputText),
    source: 'estimated',
  };
}

function splitAssembledMessages(messages: LlmMessage[]): {
  conversationMessages: LlmMessage[];
  content: string;
} {
  if (messages.length === 0) {
    return { conversationMessages: [], content: GENERATE_DIAGRAM_USER_CONTENT };
  }
  const last = messages[messages.length - 1];
  return {
    conversationMessages: messages.slice(0, -1),
    content: last.content,
  };
}

export async function materializeDiagramCanvasUseCase(
  deps: MaterializeDiagramCanvasDeps,
  input: MaterializeDiagramCanvasInput,
): Promise<FileWithContentDto> {
  const skill = getSkill('diagram');
  if (!skill) {
    throw new BadRequestException('Diagram skill is not registered.');
  }

  const plan = resolvePlan(await deps.findOwnerPlan(input.workspaceId));
  const entitlements = entitlementsForPlan(plan);
  const periodStart = getUtcMonthStart(deps.now());
  const usageBefore = await deps.repository.findUsageForPeriod(input.workspaceId, periodStart);
  const usedTokens = (usageBefore?.inputTokens ?? 0) + (usageBefore?.outputTokens ?? 0);
  if (usedTokens >= entitlements.maxLlmTokensPerMonth) {
    throwPlanLimitReached(
      'maxLlmTokensPerMonth',
      maxLlmTokensPerMonthMessage(plan, entitlements.maxLlmTokensPerMonth),
    );
  }

  const session = await deps.repository.findOrCreateSession(
    input.workspaceId,
    input.userId,
    DEFAULT_SKILL_ID,
  );
  if (session.messages.length === 0) {
    throw new BadRequestException(EMPTY_SESSION_MESSAGE);
  }

  const staleBefore = new Date(deps.now().getTime() - GENERATION_LOCK_TIMEOUT_MS);
  const lockAcquired = await deps.repository.tryAcquireLock(session.id, staleBefore);
  if (!lockAcquired) {
    throw new ConflictException('A generation is already in progress for this session');
  }

  try {
    const priorMentioned = session.mentionedFileIds ?? [];
    const idsToLoad = [...priorMentioned];
    if (input.openFileId && !idsToLoad.includes(input.openFileId)) {
      idsToLoad.push(input.openFileId);
    }
    const loadedFiles =
      idsToLoad.length > 0 ? await deps.findFilesByIds(input.workspaceId, idsToLoad) : [];
    const filesById = new Map(loadedFiles.map((file) => [file.id, file]));
    const openFile = input.openFileId ? (filesById.get(input.openFileId) ?? null) : null;
    const mentionedFiles = priorMentioned
      .map((id) => filesById.get(id))
      .filter((file): file is LoadedWorkspaceFile => Boolean(file));
    const contextFiles: PromptContextFile[] = buildPromptContextFiles({
      mentionedFiles,
      openFile,
    });

    const assembled = assemblePromptMessages(
      session.messages,
      GENERATE_DIAGRAM_USER_CONTENT,
      undefined,
      contextFiles,
    );
    const { conversationMessages, content } = splitAssembledMessages(assembled.messages);

    let generation;
    try {
      generation = await generateDiagramUseCase(
        {
          llmProvider: deps.llmProvider,
          resolveModel: () => deps.resolveModel(plan),
        },
        {
          content,
          conversationMessages,
          signal: input.signal,
        },
      );
    } catch (error) {
      deps.logProviderError?.('Assistant provider failed during diagram generation', error);
      throw new ServiceUnavailableException(PROVIDER_UNAVAILABLE_MESSAGE);
    }

    const promptTexts = assembled.messages.map((message) => message.content);
    const usage = estimateLocalUsage(
      DIAGRAM_IR_GENERATION_SYSTEM_PROMPT,
      promptTexts,
      generation.ok ? JSON.stringify(generation.ir) : generation.error,
    );
    await deps.repository.incrementUsage(
      input.workspaceId,
      periodStart,
      usage.inputTokens,
      usage.outputTokens,
    );

    if (!generation.ok) {
      throw new BadRequestException(generation.error || DIAGRAM_GENERATION_FAILURE_MESSAGE);
    }

    const folderId = input.folderId ?? null;
    const siblingNames = await deps.listSiblingNames(input.workspaceId, folderId);
    const fallbackStem = diagramTypeFallbackName(generation.ir.type, input.locale);
    const name = uniqueGeneratedFileName(
      generation.ir.title,
      '.canvas',
      siblingNames,
      fallbackStem,
    );
    const contentPayload = canvasContentFromDiagramElements(generation.elements);

    const file = await deps.createFile({
      workspaceId: input.workspaceId,
      createdById: input.userId,
      name,
      type: 'CANVAS',
      folderId,
      content: contentPayload,
    });

    await deps.repository.createMessage({
      sessionId: session.id,
      role: 'ASSISTANT',
      content: buildFileCreatedNotice(input.locale, file.name, folderId),
      status: 'COMPLETE',
    });

    return file;
  } finally {
    await deps.repository.releaseLock(session.id);
  }
}
