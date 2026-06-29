import type { Folder } from '@prisma/client';

export type FolderRecord = Folder;

export type FolderRepositoryContract = {
  findById(workspaceId: string, id: string): Promise<Folder | null>;
  findManyByWorkspace(workspaceId: string): Promise<Folder[]>;
  create(input: {
    workspaceId: string;
    createdById: string;
    name: string;
    parentId: string | null;
  }): Promise<Folder>;
  update(
    id: string,
    data: { name?: string; sortOrder?: number },
  ): Promise<Folder>;
  updateParent(id: string, parentId: string | null): Promise<Folder>;
  delete(id: string): Promise<void>;
  findSubtree(workspaceId: string, rootId: string): Promise<Folder[]>;
  findBreadcrumb(workspaceId: string, id: string): Promise<Folder[]>;
};
