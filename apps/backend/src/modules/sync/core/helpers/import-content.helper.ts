import type { FileType, JsonValue } from '@mellon/shared';

const MARKDOWN_EXTENSION = '.md';
const TEXT_EXTENSION = '.txt';

export type ImportFileContent = {
  type: FileType;
  content: JsonValue;
};

export function importContentFor(fileName: string, text: string): ImportFileContent {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(MARKDOWN_EXTENSION)) {
    return { type: 'MARKDOWN', content: { markdown: text } };
  }
  if (lower.endsWith(TEXT_EXTENSION)) {
    return { type: 'TEXT', content: { text } };
  }
  throw new Error(
    `Cannot map "${fileName}" to a Mellon file type; expected a .md or .txt extension.`,
  );
}
