import type {
  AssistantSessionDto,
  AssistantUsageDto,
  FileWithContentDto,
  GenerateDiagramCanvasRequest,
  MaterializeStageDocumentRequest,
  SendAssistantMessageRequest,
} from '@mellon/shared';

import { API_BASE_URL, apiClient, buildAuthHeaders, throwApiError } from '@/common/api/client';

export function getAssistantSession(): Promise<AssistantSessionDto> {
  return apiClient.get('/assistant/session');
}

export function getAssistantUsage(): Promise<AssistantUsageDto> {
  return apiClient.get('/assistant/usage');
}

export function clearAssistantSession(): Promise<void> {
  return apiClient.delete('/assistant/session');
}

export function materializeStageDocument(
  input: MaterializeStageDocumentRequest,
): Promise<FileWithContentDto> {
  return apiClient.post('/assistant/materialize', input);
}

export function generateDiagramCanvas(
  input: GenerateDiagramCanvasRequest,
): Promise<FileWithContentDto> {
  return apiClient.post('/assistant/generate-diagram', input);
}

export async function* streamAssistantMessage(
  input: SendAssistantMessageRequest,
  signal: AbortSignal,
): AsyncGenerator<string> {
  const response = await fetch(`${API_BASE_URL}/assistant/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...buildAuthHeaders() },
    body: JSON.stringify(input),
    signal,
  });

  if (!response.ok) await throwApiError(response);

  const reader = response.body?.getReader();
  if (!reader) throw new Error('Assistant response stream has no body reader.');

  const decoder = new TextDecoder();
  while (true) {
    const { value, done } = await reader.read();
    if (done) return;
    yield decoder.decode(value, { stream: true });
  }
}
