/**
 * Shared API contracts between backend and frontend.
 * These are foundation stubs — each is refined in its roadmap slice.
 * See docs/data-model.md.
 */

export type Id = string;

export type UserRole = 'USER' | 'ADMIN';
export type UserPlan = 'FREE' | 'PAID';
export type InvitationStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'REVOKED';

/** JSON-serializable value. Used for editor payloads whose precise shape is
 * defined by the editor libraries added in Slice 7 (no `any`). */
export type JsonValue =
  string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

export const FILE_TYPES = ['MARKDOWN', 'TEXT', 'CANVAS'] as const;
export type FileType = (typeof FILE_TYPES)[number];

/** Auth contracts (Slice 2). Backend DTOs implement the request shapes and add
 * validation; this module owns the shape shared with the frontend. */
export type AuthUser = {
  id: Id;
  email: string;
  role: UserRole;
  plan: UserPlan;
  createdAt: string;
  updatedAt: string;
};
export type RegisterRequest = { email: string; password: string };
export type LoginRequest = { email: string; password: string };
export type AuthResponse = { accessToken: string; user: AuthUser };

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

/** A file plus its JSONB `content`. Returned on single-file reads; the list
 * shape (`FileDto`) omits content to keep tree/list payloads small. */
export type FileWithContentDto = FileDto & { content: JsonValue };

/** Folder API contracts (Slice 3). Backend DTOs implement the request shapes
 * and add validation; this module owns the shape shared with the frontend. */
export type CreateFolderRequest = { name: string; parentId?: Id | null };
export type UpdateFolderRequest = { name?: string; sortOrder?: number };
export type MoveFolderRequest = { parentId: Id | null };

/** A folder with its children nested — the recursive subtree read. */
export type FolderTreeNode = FolderDto & { children: FolderTreeNode[] };

/** File API contracts (Slice 4). */
export type CreateFileRequest = {
  name: string;
  type: FileType;
  folderId?: Id | null;
  content?: JsonValue;
};
export type UpdateFileRequest = { name?: string; sortOrder?: number };
export type MoveFileRequest = { folderId: Id | null };
export type UpdateFileContentRequest = { content: JsonValue };

/** Workspace contracts (Slice 6). */
export type WorkspaceDto = {
  id: Id;
  name: string;
  ownerId: Id;
  isOwner: boolean;
  createdAt: string;
  updatedAt: string;
};

export type WorkspaceMemberDto = {
  id: Id;
  userId: Id;
  email: string;
  isOwner: boolean;
  joinedAt: string;
};

export type InvitationDto = {
  id: Id;
  workspaceId: Id;
  workspaceName: string;
  email: string;
  status: InvitationStatus;
  invitedById: Id;
  respondedAt: string | null;
  createdAt: string;
};

export type CreateWorkspaceRequest = { name: string };
export type UpdateWorkspaceRequest = { name: string };
export type InviteMemberRequest = { email: string };
