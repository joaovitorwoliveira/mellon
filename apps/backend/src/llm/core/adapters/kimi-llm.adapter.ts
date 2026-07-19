import OpenAI from 'openai';

import { estimateTokenCount } from '../../../common/helpers/estimate-tokens.helper';
import type { LlmChunk, LlmMessage, LlmProvider, LlmRequest, LlmUsage } from '../../types';
import type { KimiConfig } from '../helpers/kimi-config.helper';

const UNCONFIGURED_API_KEY_PLACEHOLDER = 'unconfigured-moonshot-api-key';
const KIMI_REQUEST_TIMEOUT_MS = 300_000;
const KIMI_TEMPERATURE = 1;

function toOpenAiMessages(
  systemPrompt: string,
  messages: LlmMessage[],
): OpenAI.Chat.ChatCompletionMessageParam[] {
  return [
    { role: 'system', content: systemPrompt },
    ...messages.map((message) => ({ role: message.role, content: message.content })),
  ];
}

function estimatePartialUsage(input: LlmRequest, outputText: string): LlmUsage {
  const promptText = [input.systemPrompt, ...input.messages.map((message) => message.content)].join(
    '\n',
  );
  return {
    inputTokens: estimateTokenCount(promptText),
    outputTokens: estimateTokenCount(outputText),
    source: 'estimated',
  };
}

export class KimiLlmAdapter implements LlmProvider {
  private readonly client: OpenAI;
  private readonly apiKeyConfigured: boolean;

  constructor(config: KimiConfig) {
    this.apiKeyConfigured = Boolean(config.apiKey);
    this.client = new OpenAI({
      apiKey: config.apiKey ?? UNCONFIGURED_API_KEY_PLACEHOLDER,
      baseURL: config.baseUrl,
      timeout: KIMI_REQUEST_TIMEOUT_MS,
    });
  }

  async *stream(input: LlmRequest): AsyncGenerator<LlmChunk> {
    if (!this.apiKeyConfigured) {
      throw new Error('MOONSHOT_API_KEY is not configured; the assistant is unavailable.');
    }

    const completionStream = await this.client.chat.completions.create(
      {
        model: input.model,
        messages: toOpenAiMessages(input.systemPrompt, input.messages),
        stream: true,
        stream_options: { include_usage: true },
        temperature: KIMI_TEMPERATURE,
      },
      { signal: input.signal },
    );

    let outputText = '';
    try {
      for await (const chunk of completionStream) {
        const delta = chunk.choices[0]?.delta?.content ?? '';
        if (delta) {
          outputText += delta;
          yield { type: 'delta', text: delta };
        }
        if (chunk.usage) {
          yield {
            type: 'usage',
            usage: {
              inputTokens: chunk.usage.prompt_tokens,
              outputTokens: chunk.usage.completion_tokens,
              source: 'reported',
            },
          };
        }
      }
    } catch (error) {
      const aborted = input.signal?.aborted === true;
      if (!aborted && outputText.length === 0) {
        throw error;
      }
      yield { type: 'usage', usage: estimatePartialUsage(input, outputText) };
      return;
    }
  }
}
