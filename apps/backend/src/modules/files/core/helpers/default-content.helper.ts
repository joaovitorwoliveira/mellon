import type { FileType, JsonValue } from '@mellon/shared';

export function defaultContentFor(type: FileType): JsonValue {
  switch (type) {
    case 'TEXT':
      return { text: '' };
    case 'MARKDOWN':
      return { markdown: '' };
    case 'CANVAS':
      return { elements: [], appState: {}, files: {} };
    case 'NOTE':
      return { schemaVersion: 1, blocks: [], assets: {} };
  }
}
