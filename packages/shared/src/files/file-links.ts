import type { Id, JsonValue } from '../common/types.js';
import type { FileType } from './types.js';

const UUID_PATTERN = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';

export const UUID_REGEX = new RegExp(`^${UUID_PATTERN}$`, 'i');

export const MELLON_FILE_LINK_SCHEME = 'mellon://file/';

export const NOTE_FILE_LINK_TYPE = 'fileLink';

export const MELLON_FILE_LINK_PATTERN = new RegExp(
  String.raw`\[([^\]]*)\]\(mellon:\/\/file\/(${UUID_PATTERN})\)`,
  'gi',
);

export type FileLinkRewriteMap = Readonly<Record<string, string>>;

export type FileLinkRewriteOptions = {
  unmapped?: 'keep' | 'plain-text';
};

function isUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

function uniqueIds(ids: string[]): Id[] {
  const seen = new Set<string>();
  const result: Id[] = [];
  for (const id of ids) {
    if (seen.has(id)) continue;
    seen.add(id);
    result.push(id);
  }
  return result;
}

function markdownFromContent(content: Record<string, JsonValue>): string {
  return typeof content.markdown === 'string' ? content.markdown : '';
}

function blocksFromContent(content: Record<string, JsonValue>): JsonValue[] {
  return Array.isArray(content.blocks) ? content.blocks : [];
}

function fileIdFromInlineNode(node: unknown): string | null {
  if (!node || typeof node !== 'object' || Array.isArray(node)) return null;
  if ((node as Record<string, unknown>).type !== NOTE_FILE_LINK_TYPE) return null;
  const props = (node as Record<string, unknown>).props;
  if (!props || typeof props !== 'object' || Array.isArray(props)) return null;
  const fileId = (props as Record<string, unknown>).fileId;
  if (typeof fileId !== 'string' || !isUuid(fileId)) return null;
  return fileId;
}

function extractMarkdownFileLinks(markdown: string): Id[] {
  const ids: string[] = [];
  const pattern = new RegExp(MELLON_FILE_LINK_PATTERN.source, MELLON_FILE_LINK_PATTERN.flags);
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(markdown)) !== null) {
    const id = match[2];
    if (id) ids.push(id);
  }
  return uniqueIds(ids);
}

function walkInlineContent(items: JsonValue[], onFileLink: (id: string) => void): void {
  for (const item of items) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const record = item as Record<string, JsonValue>;
    const fileId = fileIdFromInlineNode(record);
    if (fileId) onFileLink(fileId);
    const nested = record.content;
    if (Array.isArray(nested)) walkInlineContent(nested, onFileLink);
  }
}

function walkNoteBlock(block: JsonValue, onFileLink: (id: string) => void): void {
  if (!block || typeof block !== 'object' || Array.isArray(block)) return;
  const record = block as Record<string, JsonValue>;
  const content = record.content;
  if (Array.isArray(content)) walkInlineContent(content, onFileLink);
  const children = record.children;
  if (Array.isArray(children)) {
    for (const child of children) walkNoteBlock(child, onFileLink);
  }
}

function extractNoteFileLinks(blocks: JsonValue[]): Id[] {
  const ids: string[] = [];
  for (const block of blocks) {
    walkNoteBlock(block, (id) => ids.push(id));
  }
  return uniqueIds(ids);
}

function markdownHrefForReplacement(replacement: string): string {
  return isUuid(replacement) ? `${MELLON_FILE_LINK_SCHEME}${replacement}` : replacement;
}

function rewriteMarkdownFileLinks(
  markdown: string,
  map: FileLinkRewriteMap,
  options?: FileLinkRewriteOptions,
): string {
  return markdown.replace(
    new RegExp(MELLON_FILE_LINK_PATTERN.source, MELLON_FILE_LINK_PATTERN.flags),
    (full, display: string, id: string) => {
      const replacement = map[id];
      if (replacement === undefined) {
        return options?.unmapped === 'plain-text' ? display : full;
      }
      return `[${display}](${markdownHrefForReplacement(replacement)})`;
    },
  );
}

function fileLinkDisplayText(node: Record<string, JsonValue>): string {
  const props = node.props;
  if (!props || typeof props !== 'object' || Array.isArray(props)) return '';
  const text = (props as Record<string, JsonValue>).text;
  return typeof text === 'string' ? text : '';
}

function rewriteInlineContent(
  items: JsonValue[],
  map: FileLinkRewriteMap,
  options?: FileLinkRewriteOptions,
): { content: JsonValue[]; changed: boolean } {
  let changed = false;
  const content = items.map((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return item;
    const record = item as Record<string, JsonValue>;
    const fileId = fileIdFromInlineNode(record);
    if (fileId && map[fileId] !== undefined) {
      changed = true;
      const props = record.props as Record<string, JsonValue>;
      return {
        ...record,
        props: {
          ...props,
          fileId: map[fileId],
        },
      };
    }
    if (fileId && options?.unmapped === 'plain-text') {
      changed = true;
      return { type: 'text', text: fileLinkDisplayText(record) };
    }
    const nested = record.content;
    if (Array.isArray(nested)) {
      const rewritten = rewriteInlineContent(nested, map, options);
      if (rewritten.changed) {
        changed = true;
        return { ...record, content: rewritten.content };
      }
    }
    return item;
  });
  return { content, changed };
}

function rewriteNoteBlock(
  block: JsonValue,
  map: FileLinkRewriteMap,
  options?: FileLinkRewriteOptions,
): { block: JsonValue; changed: boolean } {
  if (!block || typeof block !== 'object' || Array.isArray(block)) {
    return { block, changed: false };
  }
  const record = block as Record<string, JsonValue>;
  let changed = false;
  const next: Record<string, JsonValue> = { ...record };

  const content = record.content;
  if (Array.isArray(content)) {
    const rewritten = rewriteInlineContent(content, map, options);
    if (rewritten.changed) {
      changed = true;
      next.content = rewritten.content;
    }
  }

  const children = record.children;
  if (Array.isArray(children)) {
    const rewrittenChildren = children.map((child) => rewriteNoteBlock(child, map, options));
    if (rewrittenChildren.some((entry) => entry.changed)) {
      changed = true;
      next.children = rewrittenChildren.map((entry) => entry.block);
    }
  }

  return { block: changed ? (next as JsonValue) : block, changed };
}

function rewriteNoteBlocks(
  blocks: JsonValue[],
  map: FileLinkRewriteMap,
  options?: FileLinkRewriteOptions,
): { blocks: JsonValue[]; changed: boolean } {
  let changed = false;
  const rewritten = blocks.map((block) => {
    const result = rewriteNoteBlock(block, map, options);
    if (result.changed) changed = true;
    return result.block;
  });
  return { blocks: rewritten, changed };
}

export function extractFileLinks(type: FileType, content: JsonValue): Id[] {
  if (!content || typeof content !== 'object' || Array.isArray(content)) return [];
  const record = content as Record<string, JsonValue>;

  switch (type) {
    case 'MARKDOWN':
      return extractMarkdownFileLinks(markdownFromContent(record));
    case 'NOTE':
      return extractNoteFileLinks(blocksFromContent(record));
    case 'CANVAS':
      return [];
  }
}

export function rewriteFileLinks(
  type: FileType,
  content: JsonValue,
  map: FileLinkRewriteMap,
  options?: FileLinkRewriteOptions,
): JsonValue {
  if (!content || typeof content !== 'object' || Array.isArray(content)) return content;
  const record = content as Record<string, JsonValue>;

  switch (type) {
    case 'MARKDOWN': {
      const markdown = markdownFromContent(record);
      const rewritten = rewriteMarkdownFileLinks(markdown, map, options);
      if (rewritten === markdown) return content;
      return { ...record, markdown: rewritten };
    }
    case 'NOTE': {
      const blocks = blocksFromContent(record);
      const rewritten = rewriteNoteBlocks(blocks, map, options);
      if (!rewritten.changed) return content;
      return { ...record, blocks: rewritten.blocks };
    }
    case 'CANVAS':
      return content;
  }
}
