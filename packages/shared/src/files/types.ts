import type { Id, JsonValue } from '../common/types.js';
import { FILE_TYPES } from './constants.js';

export type FileType = (typeof FILE_TYPES)[number];

export type TextContent = { text: string };
export type MarkdownContent = { markdown: string };
export type CanvasContent = {
  elements: JsonValue[];
  appState: JsonValue;
  files: JsonValue;
};

export type FileContent =
  | ({ type: 'TEXT' } & TextContent)
  | ({ type: 'MARKDOWN' } & MarkdownContent)
  | ({ type: 'CANVAS' } & CanvasContent);

export type FileDto = {
  id: Id;
  name: string;
  type: FileType;
  folderId: Id | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type FileWithContentDto = FileDto & { content: JsonValue };

export type CreateFileRequest = {
  name: string;
  type: FileType;
  folderId?: Id | null;
  content?: JsonValue;
};

export type UpdateFileRequest = { name?: string; sortOrder?: number };
export type MoveFileRequest = { folderId: Id | null };
export type UpdateFileContentRequest = { content: JsonValue };
