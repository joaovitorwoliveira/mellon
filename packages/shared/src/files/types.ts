import type { Id, JsonValue } from '../common/types.js';
import { FILE_TYPES } from './constants.js';

export type FileType = (typeof FILE_TYPES)[number];

export type TextContent = { text: string };
export type MarkdownContent = { markdown: string };
export type CanvasFileRef = {
  id: string;
  mimeType: string;
  key: string;
};

export type CanvasFileRefWithUrl = CanvasFileRef & { url: string };

export type CanvasContent = {
  elements: JsonValue[];
  appState: JsonValue;
  files: Record<string, CanvasFileRef>;
};

export type HydratedCanvasContent = Omit<CanvasContent, 'files'> & {
  files: Record<string, CanvasFileRefWithUrl>;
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
  contentVersion: number;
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
export type UpdateFileContentRequest = {
  content: JsonValue;
  expectedContentVersion: number;
};

export type FileContentConflict = {
  content: JsonValue;
  updatedAt: string;
  contentVersion: number;
};

export type PresignAssetUploadRequest = {
  contentType: string;
  contentLength: number;
  excalidrawFileId: string;
};

export type PresignAssetUploadResponse = {
  url: string;
  key: string;
  excalidrawFileId: string;
  expiresInSeconds: number;
};

export type ConfirmAssetUploadRequest = {
  key: string;
  excalidrawFileId: string;
  mimeType: string;
};

export type ConfirmAssetUploadResponse = {
  id: string;
  mimeType: string;
  key: string;
  url: string;
};
