import type { DiagramIr } from './types.js';

function stripCodeFence(text: string): string {
  const trimmed = text.trim();
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenceMatch?.[1]) {
    return fenceMatch[1].trim();
  }
  return trimmed;
}

export function parseDiagramIrJson(
  text: string,
): { ok: true; value: unknown } | { ok: false; error: string } {
  const candidate = stripCodeFence(text);

  try {
    const value: unknown = JSON.parse(candidate);
    return { ok: true, value };
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start === -1 || end === -1 || end <= start) {
      return {
        ok: false,
        error:
          'Model output was not valid JSON. Reply with only the diagram IR JSON object — no prose, no Excalidraw elements.',
      };
    }
    try {
      const value: unknown = JSON.parse(candidate.slice(start, end + 1));
      return { ok: true, value };
    } catch {
      return {
        ok: false,
        error:
          'Model output was not valid JSON. Reply with only the diagram IR JSON object — no prose, no Excalidraw elements.',
      };
    }
  }
}

export type ParsedDiagramIr = DiagramIr;
