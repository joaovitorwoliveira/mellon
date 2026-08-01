import {
  convertDiagramIrToElements,
  DIAGRAM_IR_GENERATION_SYSTEM_PROMPT,
  parseDiagramIrJson,
  validateDiagramIr,
  type DiagramIr,
  type LibraryElement,
} from '@mellon/shared';

import { estimateTokenCount } from '../../../../common/helpers/estimate-tokens.helper';
import type { LlmMessage, LlmProvider, LlmUsage } from '../../../../llm/types';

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
  ir: DiagramIr;
  elements: LibraryElement[];
  attempts: 1 | 2;
  usage: LlmUsage;
};

export type GenerateDiagramFailure = {
  ok: false;
  error: string;
  attempts: 1 | 2;
  validationErrors: string[];
  usage: LlmUsage;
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

function estimateAttemptUsage(messages: LlmMessage[], outputText: string): LlmUsage {
  const inputText = [
    DIAGRAM_IR_GENERATION_SYSTEM_PROMPT,
    ...messages.map((message) => message.content),
  ].join('\n');
  return {
    inputTokens: estimateTokenCount(inputText),
    outputTokens: estimateTokenCount(outputText),
    source: 'estimated',
  };
}

function sumUsage(a: LlmUsage, b: LlmUsage): LlmUsage {
  return {
    inputTokens: a.inputTokens + b.inputTokens,
    outputTokens: a.outputTokens + b.outputTokens,
    source: a.source === 'reported' && b.source === 'reported' ? 'reported' : 'estimated',
  };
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
): Promise<{ text: string; usage: LlmUsage | null }> {
  const collectText = deps.collectText ?? defaultCollectText;
  return collectText(
    deps.llmProvider.stream({
      model: deps.resolveModel(),
      systemPrompt,
      messages,
      signal,
    }),
  );
}

function attemptFromText(
  text: string,
):
  | { ok: true; ir: DiagramIr; elements: LibraryElement[] }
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
  const baseMessages: LlmMessage[] = [
    ...(input.conversationMessages ?? []),
    { role: 'user', content: input.content },
  ];

  const first = await requestIr(
    deps,
    DIAGRAM_IR_GENERATION_SYSTEM_PROMPT,
    baseMessages,
    input.signal,
  );
  const firstUsage = first.usage ?? estimateAttemptUsage(baseMessages, first.text);
  const firstAttempt = attemptFromText(first.text);
  if (firstAttempt.ok) {
    return {
      ok: true,
      ir: firstAttempt.ir,
      elements: firstAttempt.elements,
      attempts: 1,
      usage: firstUsage,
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

  const second = await requestIr(
    deps,
    DIAGRAM_IR_GENERATION_SYSTEM_PROMPT,
    retryMessages,
    input.signal,
  );
  const secondUsage = second.usage ?? estimateAttemptUsage(retryMessages, second.text);
  const totalUsage = sumUsage(firstUsage, secondUsage);
  const secondAttempt = attemptFromText(second.text);
  if (secondAttempt.ok) {
    return {
      ok: true,
      ir: secondAttempt.ir,
      elements: secondAttempt.elements,
      attempts: 2,
      usage: totalUsage,
    };
  }

  return {
    ok: false,
    error: `${DIAGRAM_GENERATION_FAILURE_MESSAGE} ${formatValidationErrors(secondAttempt.validationErrors)}`,
    attempts: 2,
    validationErrors: secondAttempt.validationErrors,
    usage: totalUsage,
  };
}
