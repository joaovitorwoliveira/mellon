import type { Id, JsonValue } from '../common/types.js';
import type { FileType } from './types.js';

export const SEARCH_HIGHLIGHT_START = String.fromCharCode(1);
export const SEARCH_HIGHLIGHT_STOP = String.fromCharCode(2);

export type FileSearchResult = {
  fileId: Id;
  name: string;
  type: FileType;
  folderId: Id | null;
  snippet: string;
};

const TEXT_BEARING_KEYS = new Set(['text', 'content']);

function collectTextValues(value: JsonValue, out: string[]): void {
  if (value === null || typeof value !== 'object') return;
  if (Array.isArray(value)) {
    for (const item of value) collectTextValues(item, out);
    return;
  }
  for (const [key, nested] of Object.entries(value)) {
    if (TEXT_BEARING_KEYS.has(key) && typeof nested === 'string') {
      out.push(nested);
    } else {
      collectTextValues(nested, out);
    }
  }
}

export function computeSearchText(type: FileType, content: JsonValue): string {
  if (!content || typeof content !== 'object' || Array.isArray(content)) return '';
  const record = content as Record<string, JsonValue>;

  switch (type) {
    case 'TEXT':
      return typeof record.text === 'string' ? record.text : '';
    case 'MARKDOWN':
      return typeof record.markdown === 'string' ? record.markdown : '';
    case 'NOTE': {
      const out: string[] = [];
      if (Array.isArray(record.blocks)) collectTextValues(record.blocks, out);
      return out.join(' ');
    }
    case 'CANVAS':
      return '';
  }
}
