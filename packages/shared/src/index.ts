/**
 * Shared API contracts between backend and frontend.
 * These are foundation stubs — each is refined in its roadmap slice.
 * See docs/data-model.md.
 */

export type Id = string;

/** JSON-serializable value. Used for editor payloads whose precise shape is
 * defined by the editor libraries added in Slice 7 (no `any`). */
export type JsonValue =
  string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

export const FILE_TYPES = ['MARKDOWN', 'TEXT', 'CANVAS'] as const;
export type FileType = (typeof FILE_TYPES)[number];

/** Per-type `File.content` payloads (the JSONB `content` column). */
export type TextContent = { text: string };
export type MarkdownContent = { doc: JsonValue }; // ProseMirror JSON
export type CanvasContent = {
  elements: JsonValue[];
  appState: JsonValue;
  files: JsonValue;
};

/** Discriminated by file type — used for app-side content validation. */
export type FileContent =
  | ({ type: 'TEXT' } & TextContent)
  | ({ type: 'MARKDOWN' } & MarkdownContent)
  | ({ type: 'CANVAS' } & CanvasContent);

export type FolderDto = {
  id: Id;
  name: string;
  parentId: Id | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type FileDto = {
  id: Id;
  name: string;
  type: FileType;
  folderId: Id | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};
