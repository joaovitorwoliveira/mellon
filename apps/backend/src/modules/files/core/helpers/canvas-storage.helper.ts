import type { CanvasFileRef, JsonValue } from '@mellon/shared';

export function extractCanvasFileRefs(
  content: JsonValue,
): Record<string, CanvasFileRef> {
  if (!content || typeof content !== 'object' || Array.isArray(content)) {
    return {};
  }

  const record = content as Record<string, unknown>;
  if (
    !record.files ||
    typeof record.files !== 'object' ||
    Array.isArray(record.files)
  ) {
    return {};
  }

  const files = record.files as Record<string, unknown>;
  const result: Record<string, CanvasFileRef> = {};

  for (const [id, ref] of Object.entries(files)) {
    if (!ref || typeof ref !== 'object' || Array.isArray(ref)) continue;
    const entry = ref as Record<string, unknown>;
    if (typeof entry.key !== 'string' || typeof entry.mimeType !== 'string') {
      continue;
    }
    result[id] = {
      id,
      mimeType: entry.mimeType,
      key: entry.key,
    };
  }

  return result;
}

export function findOrphanedCanvasKeys(
  oldRefs: Record<string, CanvasFileRef>,
  newRefs: Record<string, CanvasFileRef>,
): string[] {
  const newIds = new Set(Object.keys(newRefs));
  return Object.entries(oldRefs)
    .filter(([id]) => !newIds.has(id))
    .map(([, ref]) => ref.key);
}

export async function hydrateCanvasContent(
  content: JsonValue,
  resolveUrl: (key: string) => Promise<string>,
): Promise<JsonValue> {
  if (!content || typeof content !== 'object' || Array.isArray(content)) {
    return content;
  }

  const record = content as Record<string, unknown>;
  const refs = extractCanvasFileRefs(content);
  const ids = Object.keys(refs);
  if (ids.length === 0) {
    return content;
  }

  const urls = await Promise.all(ids.map((id) => resolveUrl(refs[id].key)));

  const hydratedFiles: Record<string, unknown> = {};
  ids.forEach((id, index) => {
    hydratedFiles[id] = { ...refs[id], url: urls[index] };
  });

  return {
    ...record,
    files: hydratedFiles,
  } as JsonValue;
}
