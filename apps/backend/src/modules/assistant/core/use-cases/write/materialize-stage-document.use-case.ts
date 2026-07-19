import {
  BadRequestException,
  ConflictException,
  ServiceUnavailableException,
} from '@nestjs/common';

import {
  DEFAULT_SKILL_ID,
  entitlementsForPlan,
  getSkill,
  isDocumentStageSkillId,
  maxLlmTokensPerMonthMessage,
  MELLON_FILE_LINK_SCHEME,
  nameCollides,
  type FileWithContentDto,
  type Locale,
  type UserPlan,
} from '@mellon/shared';

import { estimateTokenCount } from '../../../../../common/helpers/estimate-tokens.helper';
import {
  resolvePlan,
  throwPlanLimitReached,
} from '../../../../../common/helpers/plan-limit.helper';
import type { LlmProvider, LlmRequest, LlmUsage } from '../../../../../llm/types';
import type { AssistantRepositoryContract } from '../../../types';
import { buildFileCreatedNotice } from '../../helpers/build-file-created-notice.helper';
import { buildMaterializationSystemPrompt } from '../../helpers/build-materialization-system-prompt.helper';
import { buildOutputLanguageInstruction } from '../../helpers/build-output-language-instruction.helper';
import { getUtcMonthStart } from '../../helpers/usage-period.helper';
import { GENERATION_LOCK_TIMEOUT_MS } from './send-message.use-case';

const PROVIDER_UNAVAILABLE_MESSAGE =
  'The assistant is temporarily unavailable. Please try again in a moment.';
const EMPTY_SESSION_MESSAGE = 'There is nothing to write to a document yet.';
const EMPTY_SYNTHESIS_MESSAGE =
  'The assistant could not synthesize a document from this conversation.';

export type CreateMaterializedFileInput = {
  workspaceId: string;
  createdById: string;
  name: string;
  type: 'MARKDOWN';
  folderId: string | null;
  content: { markdown: string };
};

export type MaterializeStageDocumentDeps = {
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
  createFile: (input: CreateMaterializedFileInput) => Promise<FileWithContentDto>;
  listSiblingNames: (workspaceId: string, folderId: string | null) => Promise<string[]>;
  findOwnerPlan: (workspaceId: string) => Promise<UserPlan | null>;
  resolveModel: (plan: UserPlan) => string;
  now: () => Date;
  logProviderError?: (message: string, error: unknown) => void;
};

export type PreviousStageDocument = {
  id: string;
  name: string;
  content: string;
};

export type MaterializeStageDocumentInput = {
  workspaceId: string;
  userId: string;
  skillId: string;
  locale: Locale;
  folderId?: string | null;
  previousDocument?: PreviousStageDocument | null;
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

function formatConversationForSynthesis(messages: { role: string; content: string }[]): string {
  return messages
    .map((message) => {
      const speaker = message.role === 'USER' ? 'User' : 'Assistant';
      return `${speaker}:\n${message.content}`;
    })
    .join('\n\n');
}

function stripCodeFences(text: string): string {
  const trimmed = text.trim();
  const fenced = trimmed.match(/^```(?:markdown|md)?\s*\n?([\s\S]*?)\n?```$/i);
  return fenced ? fenced[1].trim() : trimmed;
}

function uniqueMarkdownName(stem: string, siblingNames: string[]): string {
  let candidate = `${stem}.md`;
  let attempt = 2;
  while (nameCollides({ name: candidate, siblingNames })) {
    candidate = `${stem} ${attempt}.md`;
    attempt += 1;
  }
  return candidate;
}

function formatMarkdownFileLink(name: string, fileId: string): string {
  return `[${name}](${MELLON_FILE_LINK_SCHEME}${fileId})`;
}

function buildSynthesisUserContent(
  conversation: string,
  previousDocument: PreviousStageDocument | null | undefined,
): string {
  const sections = ['Synthesize the following Stage conversation into a document.', ''];

  if (previousDocument) {
    sections.push(
      'Previous stage document (use as background only — do not copy its text; a wikilink will be added separately):',
      `Title: ${previousDocument.name}`,
      previousDocument.content,
      '',
    );
  }

  sections.push(conversation);
  return sections.join('\n');
}

function withPreviousDocumentLink(
  markdown: string,
  previousDocument: PreviousStageDocument | null | undefined,
): string {
  if (!previousDocument) return markdown;
  return `${formatMarkdownFileLink(previousDocument.name, previousDocument.id)}\n\n${markdown}`;
}

async function collectCompletion(
  llmProvider: LlmProvider,
  request: LlmRequest,
): Promise<{ text: string; usage: LlmUsage | null }> {
  let text = '';
  let usage: LlmUsage | null = null;
  for await (const chunk of llmProvider.stream(request)) {
    if (chunk.type === 'delta') {
      text += chunk.text;
    } else {
      usage = chunk.usage;
    }
  }
  return { text, usage };
}

export async function materializeStageDocumentUseCase(
  deps: MaterializeStageDocumentDeps,
  input: MaterializeStageDocumentInput,
): Promise<FileWithContentDto> {
  if (!isDocumentStageSkillId(input.skillId)) {
    throw new BadRequestException(`Unknown or non-document skill id: ${input.skillId}`);
  }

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
  if (session.messages.length === 0) {
    throw new BadRequestException(EMPTY_SESSION_MESSAGE);
  }

  const staleBefore = new Date(deps.now().getTime() - GENERATION_LOCK_TIMEOUT_MS);
  const lockAcquired = await deps.repository.tryAcquireLock(session.id, staleBefore);
  if (!lockAcquired) {
    throw new ConflictException('A generation is already in progress for this session');
  }

  try {
    const systemPrompt = [
      buildMaterializationSystemPrompt(input.skillId),
      buildOutputLanguageInstruction(input.locale),
    ].join('\n\n');
    const conversation = formatConversationForSynthesis(session.messages);
    const userContent = buildSynthesisUserContent(conversation, input.previousDocument);

    const model = deps.resolveModel(plan);
    let synthesisText = '';
    let usage: LlmUsage | null = null;

    try {
      const completion = await collectCompletion(deps.llmProvider, {
        model,
        systemPrompt,
        messages: [{ role: 'user', content: userContent }],
        signal: input.signal,
      });
      synthesisText = stripCodeFences(completion.text);
      usage = completion.usage;
    } catch (error) {
      deps.logProviderError?.('Assistant provider failed during materialization', error);
      throw new ServiceUnavailableException(PROVIDER_UNAVAILABLE_MESSAGE);
    }

    if (synthesisText.length === 0) {
      throw new BadRequestException(EMPTY_SYNTHESIS_MESSAGE);
    }

    const markdown = withPreviousDocumentLink(synthesisText, input.previousDocument);
    const folderId = input.folderId ?? null;
    const siblingNames = await deps.listSiblingNames(input.workspaceId, folderId);
    const name = uniqueMarkdownName(skill.name, siblingNames);

    const file = await deps.createFile({
      workspaceId: input.workspaceId,
      createdById: input.userId,
      name,
      type: 'MARKDOWN',
      folderId,
      content: { markdown },
    });

    await deps.repository.createMessage({
      sessionId: session.id,
      role: 'ASSISTANT',
      content: buildFileCreatedNotice(input.locale, file.name, folderId),
      status: 'COMPLETE',
    });

    const finalUsage = usage ?? estimateLocalUsage(systemPrompt, [userContent], synthesisText);
    await deps.repository.incrementUsage(
      input.workspaceId,
      periodStart,
      finalUsage.inputTokens,
      finalUsage.outputTokens,
    );

    return file;
  } finally {
    await deps.repository.releaseLock(session.id);
  }
}
