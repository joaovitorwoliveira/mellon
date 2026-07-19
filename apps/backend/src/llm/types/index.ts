export type LlmRole = 'user' | 'assistant';

export type LlmMessage = {
  role: LlmRole;
  content: string;
};

export type LlmUsageSource = 'reported' | 'estimated';

export type LlmUsage = {
  inputTokens: number;
  outputTokens: number;
  source: LlmUsageSource;
};

export type LlmRequest = {
  model: string;
  systemPrompt: string;
  messages: LlmMessage[];
  signal?: AbortSignal;
};

export type LlmDeltaChunk = {
  type: 'delta';
  text: string;
};

export type LlmUsageChunk = {
  type: 'usage';
  usage: LlmUsage;
};

export type LlmChunk = LlmDeltaChunk | LlmUsageChunk;

export type LlmProvider = {
  stream(input: LlmRequest): AsyncIterable<LlmChunk>;
};
