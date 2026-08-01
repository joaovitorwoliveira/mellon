import type { LlmRequest } from '../../../../../llm/types';
import {
  DIAGRAM_GENERATION_FAILURE_MESSAGE,
  generateDiagramUseCase,
  type GenerateDiagramDeps,
} from '../generate-diagram.helper';

const VALID_IR = {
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

async function* textStream(text: string) {
  await Promise.resolve();
  yield { type: 'delta' as const, text };
  yield {
    type: 'usage' as const,
    usage: { inputTokens: 1, outputTokens: 1, source: 'reported' as const },
  };
}

function makeDeps(responses: string[]): {
  deps: GenerateDiagramDeps;
  requests: LlmRequest[];
} {
  let call = 0;
  const requests: LlmRequest[] = [];
  return {
    requests,
    deps: {
      llmProvider: {
        stream: (request: LlmRequest) => {
          requests.push(request);
          const text = responses[call] ?? '';
          call += 1;
          return textStream(text);
        },
      },
      resolveModel: () => 'test-model',
    },
  };
}

describe('generateDiagramUseCase', () => {
  it('converts a valid system-design IR on the first attempt', async () => {
    const { deps, requests } = makeDeps([JSON.stringify(VALID_IR)]);
    const result = await generateDiagramUseCase(deps, { content: 'draw the api and db' });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.attempts).toBe(1);
    expect(result.ir.components).toHaveLength(2);
    expect(result.elements.some((element) => element.type === 'arrow')).toBe(true);
    expect(
      result.elements.some((element) => element.type === 'text' && element.text === 'API'),
    ).toBe(true);
    expect(requests).toHaveLength(1);
    expect(result.usage).toEqual({ inputTokens: 1, outputTokens: 1, source: 'reported' });
  });

  it('retries once when the first IR is invalid and succeeds with a fixed second response', async () => {
    const { deps, requests } = makeDeps([JSON.stringify(INVALID_IR), JSON.stringify(VALID_IR)]);
    const result = await generateDiagramUseCase(deps, { content: 'draw the api and db' });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.attempts).toBe(2);
    expect(result.elements.length).toBeGreaterThan(0);
    expect(requests).toHaveLength(2);
    expect(result.usage).toEqual({ inputTokens: 2, outputTokens: 2, source: 'reported' });

    const retryUser = requests[1]?.messages[requests[1].messages.length - 1];
    expect(retryUser?.role).toBe('user');
    expect(retryUser?.content).toContain('missing');
    expect(retryUser?.content).toContain('Validation errors');
  });

  it('returns a clear failure with no elements when both attempts are invalid', async () => {
    const { deps, requests } = makeDeps([JSON.stringify(INVALID_IR), JSON.stringify(INVALID_IR)]);
    const result = await generateDiagramUseCase(deps, { content: 'draw the api and db' });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.attempts).toBe(2);
    expect(result.error).toContain(DIAGRAM_GENERATION_FAILURE_MESSAGE);
    expect(result.validationErrors.some((message) => message.includes('missing'))).toBe(true);
    expect(requests).toHaveLength(2);
    expect(result.usage).toEqual({ inputTokens: 2, outputTokens: 2, source: 'reported' });
  });
});
