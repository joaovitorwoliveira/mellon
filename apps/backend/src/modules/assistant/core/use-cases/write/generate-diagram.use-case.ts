import {
  convertDiagramIrToElements,
  getSkill,
  parseDiagramIrJson,
  validateDiagramIr,
  type LibraryElement,
  type SystemDesignDiagramIr,
} from '@mellon/shared';

import type { LlmMessage, LlmProvider, LlmUsage } from '../../../../../llm/types';

export const DIAGRAM_GENERATION_FAILURE_MESSAGE =
  'Diagram generation failed after a retry: the model returned invalid diagram IR both times.';

export type GenerateDiagramDeps = {
  llmProvider: LlmProvider;
  resolveModel: () => string;
  collectText?: (
    stream: AsyncIterable<{ type: string; text?: string; usage?: LlmUsage }>,
  ) => Promise<{
    text: string;
    usage: LlmUsage | null;
  }>;
};

export type GenerateDiagramInput = {
  content: string;
  signal?: AbortSignal;
  conversationMessages?: LlmMessage[];
};

export type GenerateDiagramSuccess = {
  ok: true;
  ir: SystemDesignDiagramIr;
  elements: LibraryElement[];
  attempts: 1 | 2;
};

export type GenerateDiagramFailure = {
  ok: false;
  error: string;
  attempts: 1 | 2;
  validationErrors: string[];
};

export type GenerateDiagramResult = GenerateDiagramSuccess | GenerateDiagramFailure;

async function defaultCollectText(
  stream: AsyncIterable<{ type: string; text?: string; usage?: LlmUsage }>,
): Promise<{ text: string; usage: LlmUsage | null }> {
  let text = '';
  let usage: LlmUsage | null = null;
  for await (const chunk of stream) {
    if (chunk.type === 'delta' && typeof chunk.text === 'string') {
      text += chunk.text;
    } else if (chunk.type === 'usage' && chunk.usage) {
      usage = chunk.usage;
    }
  }
  return { text, usage };
}

function formatValidationErrors(messages: string[]): string {
  return messages.join(' ');
}

function buildRetryUserMessage(previousOutput: string, validationErrors: string[]): string {
  return [
    'Your previous diagram IR failed validation. Fix every error and reply with corrected IR JSON only — never Excalidraw JSON.',
    '',
    'Validation errors:',
    ...validationErrors.map((message) => `- ${message}`),
    '',
    'Previous output:',
    previousOutput,
  ].join('\n');
}

async function requestIr(
  deps: GenerateDiagramDeps,
  systemPrompt: string,
  messages: LlmMessage[],
  signal?: AbortSignal,
): Promise<{ text: string }> {
  const collectText = deps.collectText ?? defaultCollectText;
  const collected = await collectText(
    deps.llmProvider.stream({
      model: deps.resolveModel(),
      systemPrompt,
      messages,
      signal,
    }),
  );
  return { text: collected.text };
}

function attemptFromText(
  text: string,
):
  | { ok: true; ir: SystemDesignDiagramIr; elements: LibraryElement[] }
  | { ok: false; validationErrors: string[] } {
  const parsed = parseDiagramIrJson(text);
  if (!parsed.ok) {
    return { ok: false, validationErrors: [parsed.error] };
  }

  const validation = validateDiagramIr(parsed.value);
  if (!validation.ok) {
    return {
      ok: false,
      validationErrors: validation.errors.map((error) => error.message),
    };
  }

  return {
    ok: true,
    ir: validation.ir,
    elements: convertDiagramIrToElements(validation.ir),
  };
}

export async function generateDiagramUseCase(
  deps: GenerateDiagramDeps,
  input: GenerateDiagramInput,
): Promise<GenerateDiagramResult> {
  const skill = getSkill('diagram');
  if (!skill) {
    return {
      ok: false,
      error: 'Diagram skill is not registered.',
      attempts: 1,
      validationErrors: ['Diagram skill is not registered.'],
    };
  }

  const baseMessages: LlmMessage[] = [
    ...(input.conversationMessages ?? []),
    { role: 'user', content: input.content },
  ];

  const first = await requestIr(deps, skill.systemPrompt, baseMessages, input.signal);
  const firstAttempt = attemptFromText(first.text);
  if (firstAttempt.ok) {
    return {
      ok: true,
      ir: firstAttempt.ir,
      elements: firstAttempt.elements,
      attempts: 1,
    };
  }

  const retryMessages: LlmMessage[] = [
    ...baseMessages,
    { role: 'assistant', content: first.text },
    {
      role: 'user',
      content: buildRetryUserMessage(first.text, firstAttempt.validationErrors),
    },
  ];

  const second = await requestIr(deps, skill.systemPrompt, retryMessages, input.signal);
  const secondAttempt = attemptFromText(second.text);
  if (secondAttempt.ok) {
    return {
      ok: true,
      ir: secondAttempt.ir,
      elements: secondAttempt.elements,
      attempts: 2,
    };
  }

  return {
    ok: false,
    error: `${DIAGRAM_GENERATION_FAILURE_MESSAGE} ${formatValidationErrors(secondAttempt.validationErrors)}`,
    attempts: 2,
    validationErrors: secondAttempt.validationErrors,
  };
}
