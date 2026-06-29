import type { FileType, JsonValue } from '@mellon/shared';

export function defaultContentFor(type: FileType): JsonValue {
  switch (type) {
    case 'TEXT':
      return { text: '' };
    case 'MARKDOWN':
      return { doc: { type: 'doc', content: [] } };
    case 'CANVAS':
      return { elements: [], appState: {}, files: {} };
  }
}
