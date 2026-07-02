import type { CanvasFileRef, JsonValue } from '@mellon/shared';

export type AssetRef = {
  id: string;
  mimeType: string;
  key: string;
};

type AssetField = 'files' | 'assets';

function extractAssetRefs(content: JsonValue, field: AssetField): Record<string, AssetRef> {
  if (!content || typeof content !== 'object' || Array.isArray(content)) {
    return {};
  }

  const record = content as Record<string, unknown>;
  const raw = record[field];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {};
  }

  const files = raw as Record<string, unknown>;
  const result: Record<string, AssetRef> = {};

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

export function extractCanvasFileRefs(content: JsonValue): Record<string, CanvasFileRef> {
  return extractAssetRefs(content, 'files');
}

export function extractNoteAssetRefs(content: JsonValue): Record<string, AssetRef> {
  return extractAssetRefs(content, 'assets');
}

export function findOrphanedAssetKeys(
  oldRefs: Record<string, AssetRef>,
  newRefs: Record<string, AssetRef>,
): string[] {
  const newIds = new Set(Object.keys(newRefs));
  return Object.entries(oldRefs)
    .filter(([id]) => !newIds.has(id))
    .map(([, ref]) => ref.key);
}

export const findOrphanedCanvasKeys = findOrphanedAssetKeys;

async function hydrateAssetField(
  content: JsonValue,
  field: AssetField,
  resolveUrl: (key: string) => Promise<string>,
): Promise<JsonValue> {
  if (!content || typeof content !== 'object' || Array.isArray(content)) {
    return content;
  }

  const record = content as Record<string, unknown>;
  const refs = extractAssetRefs(content, field);
  const ids = Object.keys(refs);
  if (ids.length === 0) {
    return content;
  }

  const urls = await Promise.all(ids.map((id) => resolveUrl(refs[id].key)));

  const hydrated: Record<string, unknown> = {};
  ids.forEach((id, index) => {
    hydrated[id] = { ...refs[id], url: urls[index] };
  });

  return {
    ...record,
    [field]: hydrated,
  } as JsonValue;
}

export async function hydrateCanvasContent(
  content: JsonValue,
  resolveUrl: (key: string) => Promise<string>,
): Promise<JsonValue> {
  return hydrateAssetField(content, 'files', resolveUrl);
}

export async function hydrateNoteContent(
  content: JsonValue,
  resolveUrl: (key: string) => Promise<string>,
): Promise<JsonValue> {
  return hydrateAssetField(content, 'assets', resolveUrl);
}
