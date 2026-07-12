import type { FileType, JsonValue } from '@mellon/shared';

const MARKDOWN_TYPE: FileType = 'MARKDOWN';
const TEXT_TYPE: FileType = 'TEXT';
const MARKDOWN_FIELD = 'markdown';
const TEXT_FIELD = 'text';

export function exportContentFor(fileType: FileType, content: JsonValue): string {
  if (fileType === MARKDOWN_TYPE) {
    return extractStringField(content, MARKDOWN_FIELD, fileType);
  }
  if (fileType === TEXT_TYPE) {
    return extractStringField(content, TEXT_FIELD, fileType);
  }
  throw new Error(
    `Cannot export file type "${fileType}" to a repository blob; expected MARKDOWN or TEXT.`,
  );
}

function extractStringField(content: JsonValue, field: string, fileType: FileType): string {
  if (typeof content !== 'object' || content === null || Array.isArray(content)) {
    throw new Error(
      `Cannot export ${fileType} content: expected an object with a "${field}" field.`,
    );
  }
  const value = content[field];
  if (typeof value !== 'string') {
    throw new Error(
      `Cannot export ${fileType} content: "${field}" field is missing or not a string.`,
    );
  }
  return value;
}
