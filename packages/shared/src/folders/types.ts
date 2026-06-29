import type { Id } from '../common/types.js';

export type FolderDto = {
  id: Id;
  name: string;
  parentId: Id | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type FolderTreeNode = FolderDto & { children: FolderTreeNode[] };

export type CreateFolderRequest = { name: string; parentId?: Id | null };
export type UpdateFolderRequest = { name?: string; sortOrder?: number };
export type MoveFolderRequest = { parentId: Id | null };
