import type { JsonValue, NoteAssetRef, NoteAssetRefWithUrl, NoteContent } from '@mellon/shared';

const EMPTY_NOTE: NoteContent = { schemaVersion: 1, blocks: [], assets: {} };

const DISABLED_SLASH_KEYS = new Set(['video', 'audio', 'file']);

export const NOTE_IMAGE_MAX_BYTES = 10 * 1024 * 1024;

function isNoteAssetRef(value: unknown): value is NoteAssetRef {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === 'string' &&
    typeof record.mimeType === 'string' &&
    typeof record.key === 'string'
  );
}

function isNoteAssetRefWithUrl(value: unknown): value is NoteAssetRefWithUrl {
  if (!isNoteAssetRef(value)) return false;
  return typeof (value as NoteAssetRefWithUrl).url === 'string';
}

export function noteContentFromJson(content: JsonValue): NoteContent {
  if (!content || typeof content !== 'object' || Array.isArray(content)) {
    return { ...EMPTY_NOTE };
  }

  const record = content as Record<string, unknown>;
  const schemaVersion = record.schemaVersion === 1 ? 1 : 1;
  const rawAssets =
    record.assets && typeof record.assets === 'object' && !Array.isArray(record.assets)
      ? (record.assets as Record<string, unknown>)
      : {};

  const assets: Record<string, NoteAssetRef> = {};
  for (const [id, ref] of Object.entries(rawAssets)) {
    if (isNoteAssetRef(ref)) {
      assets[id] = { id: ref.id ?? id, mimeType: ref.mimeType, key: ref.key };
    }
  }

  return {
    schemaVersion,
    blocks: Array.isArray(record.blocks) ? (record.blocks as JsonValue[]) : [],
    assets,
  };
}

export function validateNoteImportEnvelope(raw: unknown): NoteContent {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Invalid .note file: expected a JSON object');
  }

  const record = raw as Record<string, unknown>;
  if (record.schemaVersion !== 1) {
    throw new Error('Invalid .note file: unsupported schemaVersion');
  }
  if (!Array.isArray(record.blocks)) {
    throw new Error('Invalid .note file: blocks must be an array');
  }

  return noteContentFromJson(raw as JsonValue);
}

export function extractHydratedNoteAssets(
  content: JsonValue,
): Record<string, NoteAssetRefWithUrl> {
  const { assets } = noteContentFromJson(content);
  const result: Record<string, NoteAssetRefWithUrl> = {};
  const raw = (content as Record<string, unknown>).assets as Record<string, unknown> | undefined;
  for (const id of Object.keys(assets)) {
    const hydrated = raw?.[id];
    if (isNoteAssetRefWithUrl(hydrated)) {
      result[id] = hydrated;
    }
  }
  return result;
}

type BlockRecord = Record<string, unknown>;

function mapBlocks(
  blocks: JsonValue[],
  transform: (block: BlockRecord) => BlockRecord,
): JsonValue[] {
  return blocks.map((block) => {
    if (!block || typeof block !== 'object' || Array.isArray(block)) return block;
    const record = transform(block as BlockRecord);
    const children = record.children;
    if (Array.isArray(children)) {
      return {
        ...record,
        children: mapBlocks(children as JsonValue[], transform),
      } as JsonValue;
    }
    return record as JsonValue;
  });
}

export function blocksForEditor(content: JsonValue): JsonValue[] {
  const hydrated = extractHydratedNoteAssets(content);
  const { blocks } = noteContentFromJson(content);

  return mapBlocks(blocks, (block) => {
    if (block.type !== 'image') return block;
    const props =
      block.props && typeof block.props === 'object' && !Array.isArray(block.props)
        ? { ...(block.props as Record<string, unknown>) }
        : {};
    const assetId = typeof props.assetId === 'string' ? props.assetId : null;
    if (!assetId) return block;
    const ref = hydrated[assetId];
    if (!ref) return block;
    return {
      ...block,
      props: {
        ...props,
        url: ref.url,
      },
    };
  });
}

export function blocksForPersist(
  blocks: JsonValue[],
  assets: Record<string, NoteAssetRef>,
  urlToAssetId: Record<string, string> = {},
): JsonValue[] {
  const urlMap = new Map<string, string>(Object.entries(urlToAssetId));
  for (const [id, ref] of Object.entries(assets)) {
    const hydrated = ref as NoteAssetRef & { url?: string };
    if (hydrated.url) urlMap.set(hydrated.url, id);
  }

  return mapBlocks(blocks, (block) => {
    if (block.type !== 'image') return block;
    const props =
      block.props && typeof block.props === 'object' && !Array.isArray(block.props)
        ? { ...(block.props as Record<string, unknown>) }
        : {};
    const url = typeof props.url === 'string' ? props.url : null;
    let assetId = typeof props.assetId === 'string' ? props.assetId : null;
    if (!assetId && url) {
      assetId = urlMap.get(url) ?? null;
    }
    if (!assetId) return block;
    const { url: _url, ...rest } = props;
    return {
      ...block,
      props: {
        ...rest,
        assetId,
      },
    };
  });
}

function stableStringify(value: JsonValue): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value) ?? 'null';
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item as JsonValue)).join(',')}]`;
  }
  const record = value as Record<string, JsonValue>;
  const keys = Object.keys(record)
    .filter((key) => record[key] !== undefined)
    .sort();
  return `{${keys
    .map((key) => `${JSON.stringify(key)}:${stableStringify(record[key])}`)
    .join(',')}}`;
}

export function noteDirtyKey(blocks: JsonValue[], assets: Record<string, NoteAssetRef>): string {
  return stableStringify({ blocks, assets } as JsonValue);
}

export function noteContentPayload(
  blocks: JsonValue[],
  assets: Record<string, NoteAssetRef>,
  urlToAssetId: Record<string, string> = {},
): JsonValue {
  return {
    schemaVersion: 1,
    blocks: blocksForPersist(blocks, assets, urlToAssetId),
    assets,
  };
}

export function notePersistedSnapshotKey(content: JsonValue): string {
  const parsed = noteContentFromJson(content);
  return noteDirtyKey(parsed.blocks, parsed.assets);
}

export function noteEditorPersistedSnapshotKey(
  blocks: JsonValue[],
  assets: Record<string, NoteAssetRef>,
  urlToAssetId: Record<string, string> = {},
): string {
  return notePersistedSnapshotKey(noteContentPayload(blocks, assets, urlToAssetId));
}

export function seedNoteAssetsFromContent(content: JsonValue): Record<string, NoteAssetRef> {
  return noteContentFromJson(content).assets;
}

export function noteSlashMenuKeys(): Set<string> {
  return DISABLED_SLASH_KEYS;
}

export function noteEnvelopeJson(content: JsonValue): string {
  const parsed = noteContentFromJson(content);
  return JSON.stringify(
    {
      schemaVersion: parsed.schemaVersion,
      blocks: parsed.blocks,
      assets: parsed.assets,
    },
    null,
    2,
  );
}
