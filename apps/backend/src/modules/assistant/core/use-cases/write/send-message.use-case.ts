import {
  BadRequestException,
  ConflictException,
  ServiceUnavailableException,
} from '@nestjs/common';

import {
  ASSISTANT_STREAM_EVENT_COMPLETION,
  ASSISTANT_STREAM_EVENT_ERROR,
  ASSISTANT_STREAM_EVENT_TEXT_DELTA,
  ASSISTANT_STREAM_EVENT_TRUNCATION_NOTICE,
  DEFAULT_SKILL_ID,
  entitlementsForPlan,
  getSkill,
  maxLlmTokensPerMonthMessage,
  type AssistantStreamEvent,
  type AssistantUsageDto,
  type FileType,
  type JsonValue,
  type Locale,
  type UserPlan,
} from '@mellon/shared';

import { estimateTokenCount } from '../../../../../common/helpers/estimate-tokens.helper';
import {
  resolvePlan,
  throwPlanLimitReached,
} from '../../../../../common/helpers/plan-limit.helper';
import type { LlmProvider, LlmUsage } from '../../../../../llm/types';
import type { AssistantRepositoryContract } from '../../../types';
import { assemblePromptMessages } from '../../helpers/assemble-prompt-messages.helper';
import { buildOutputLanguageInstruction } from '../../helpers/build-output-language-instruction.helper';
import {
  buildPromptContextFiles,
  mergeMentionedFileIds,
  type LoadedWorkspaceFile,
} from '../../helpers/build-prompt-context-files.helper';
import { toAssistantUsageDto } from '../../helpers/to-assistant-usage-dto.helper';
import { getUtcMonthStart } from '../../helpers/usage-period.helper';

export const GENERATION_LOCK_TIMEOUT_MS = 5 * 60_000;

const TRUNCATION_NOTICE_MESSAGE =
  'This conversation has grown long enough that the assistant can no longer see its start. Start a fresh conversation if it seems to be forgetting earlier context.';
const PROVIDER_INTERRUPTED_MESSAGE = 'The connection to the assistant was interrupted.';
const PROVIDER_UNAVAILABLE_MESSAGE =
  'The assistant is temporarily unavailable. Please try again in a moment.';

export type SendMessageDeps = {
  repository: Pick<
    AssistantRepositoryContract,
    | 'findOrCreateSession'
    | 'updateSessionSkill'
    | 'updateSessionMentionedFileIds'
    | 'tryAcquireLock'
    | 'releaseLock'
    | 'createMessage'
    | 'findUsageForPeriod'
    | 'incrementUsage'
  >;
  llmProvider: LlmProvider;
  findOwnerPlan: (workspaceId: string) => Promise<UserPlan | null>;
  resolveModel: (plan: UserPlan) => string;
  findFilesByIds: (workspaceId: string, ids: string[]) => Promise<LoadedWorkspaceFile[]>;
  now: () => Date;
  logProviderError?: (message: string, error: unknown) => void;
};

export type SendMessageInput = {
  workspaceId: string;
  userId: string;
  content: string;
  skillId: string;
  mentionedFileIds?: string[];
  openFileId?: string | null;
  locale: Locale;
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

async function debitUsage(
  deps: SendMessageDeps,
  workspaceId: string,
  periodStart: Date,
  usage: LlmUsage,
  limit: number,
): Promise<AssistantUsageDto> {
  const row = await deps.repository.incrementUsage(
    workspaceId,
    periodStart,
    usage.inputTokens,
    usage.outputTokens,
  );
  return toAssistantUsageDto(row, limit, periodStart);
}

function toLoadedFile(file: {
  id: string;
  name: string;
  type: FileType;
  content: JsonValue;
}): LoadedWorkspaceFile {
  return {
    id: file.id,
    name: file.name,
    type: file.type,
    content: file.content,
  };
}

export async function* sendMessageUseCase(
  deps: SendMessageDeps,
  input: SendMessageInput,
): AsyncGenerator<AssistantStreamEvent> {
  const skill = getSkill(input.skillId);
  if (!skill) {
    throw new BadRequestException(`Unknown skill id: ${input.skillId}`);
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
  const staleBefore = new Date(deps.now().getTime() - GENERATION_LOCK_TIMEOUT_MS);
  const lockAcquired = await deps.repository.tryAcquireLock(session.id, staleBefore);
  if (!lockAcquired) {
    throw new ConflictException('A generation is already in progress for this session');
  }

  try {
    if (session.skillId !== input.skillId) {
      await deps.repository.updateSessionSkill(session.id, input.skillId);
    }

    const newlyMentioned = input.mentionedFileIds ?? [];
    const priorMentioned = session.mentionedFileIds ?? [];
    const mentionedFileIds = mergeMentionedFileIds(priorMentioned, newlyMentioned);
    if (mentionedFileIds.length !== priorMentioned.length) {
      await deps.repository.updateSessionMentionedFileIds(session.id, mentionedFileIds);
    }

    await deps.repository.createMessage({
      sessionId: session.id,
      role: 'USER',
      content: input.content,
      status: 'COMPLETE',
    });

    const idsToLoad = [...mentionedFileIds];
    if (input.openFileId && !idsToLoad.includes(input.openFileId)) {
      idsToLoad.push(input.openFileId);
    }
    const loadedFiles = await deps.findFilesByIds(input.workspaceId, idsToLoad);
    const byId = new Map(loadedFiles.map((file) => [file.id, toLoadedFile(file)]));
    const mentionedFiles = mentionedFileIds
      .map((id) => byId.get(id))
      .filter((file): file is LoadedWorkspaceFile => file !== undefined);
    const openFile = input.openFileId ? (byId.get(input.openFileId) ?? null) : null;
    const contextFiles = buildPromptContextFiles({ mentionedFiles, openFile });

    const systemPrompt = `${skill.systemPrompt}\n\n${buildOutputLanguageInstruction(input.locale)}`;
    const assembled = assemblePromptMessages(
      session.messages,
      input.content,
      undefined,
      contextFiles,
    );
    const model = deps.resolveModel(plan);

    let assistantText = '';
    let usage: LlmUsage | null = null;
    let hasYielded = false;

    try {
      if (assembled.truncated) {
        yield {
          type: ASSISTANT_STREAM_EVENT_TRUNCATION_NOTICE,
          message: TRUNCATION_NOTICE_MESSAGE,
        };
        hasYielded = true;
      }

      for await (const chunk of deps.llmProvider.stream({
        model,
        systemPrompt,
        messages: assembled.messages,
        signal: input.signal,
      })) {
        if (chunk.type === 'delta') {
          assistantText += chunk.text;
          yield { type: ASSISTANT_STREAM_EVENT_TEXT_DELTA, delta: chunk.text };
          hasYielded = true;
        } else {
          usage = chunk.usage;
        }
      }
    } catch (error) {
      if (!hasYielded) {
        deps.logProviderError?.('Assistant provider failed before producing any output', error);
        throw new ServiceUnavailableException(PROVIDER_UNAVAILABLE_MESSAGE);
      }

      deps.logProviderError?.('Assistant provider failed mid-stream', error);
      if (assistantText.length > 0) {
        await deps.repository.createMessage({
          sessionId: session.id,
          role: 'ASSISTANT',
          content: assistantText,
          status: 'INCOMPLETE',
        });
        const finalUsage =
          usage ??
          estimateLocalUsage(
            systemPrompt,
            assembled.messages.map((message) => message.content),
            assistantText,
          );
        await debitUsage(
          deps,
          input.workspaceId,
          periodStart,
          finalUsage,
          entitlements.maxLlmTokensPerMonth,
        );
      }
      yield { type: ASSISTANT_STREAM_EVENT_ERROR, message: PROVIDER_INTERRUPTED_MESSAGE };
      return;
    }

    if (assistantText.length === 0) {
      if (usage && (usage.inputTokens > 0 || usage.outputTokens > 0)) {
        await debitUsage(
          deps,
          input.workspaceId,
          periodStart,
          usage,
          entitlements.maxLlmTokensPerMonth,
        );
      }
      return;
    }

    const finalUsage =
      usage ??
      estimateLocalUsage(
        systemPrompt,
        assembled.messages.map((message) => message.content),
        assistantText,
      );
    const status = finalUsage.source === 'reported' ? 'COMPLETE' : 'INCOMPLETE';
    const assistantMessage = await deps.repository.createMessage({
      sessionId: session.id,
      role: 'ASSISTANT',
      content: assistantText,
      status,
    });
    const usageDto = await debitUsage(
      deps,
      input.workspaceId,
      periodStart,
      finalUsage,
      entitlements.maxLlmTokensPerMonth,
    );
    yield {
      type: ASSISTANT_STREAM_EVENT_COMPLETION,
      messageId: assistantMessage.id,
      usage: usageDto,
    };
  } finally {
    await deps.repository.releaseLock(session.id);
  }
}
