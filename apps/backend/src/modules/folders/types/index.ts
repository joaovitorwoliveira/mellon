import type { Folder } from '@prisma/client';

export type FolderRecord = Folder;

export type FolderRepositoryContract = {
  findById(ownerId: string, id: string): Promise<Folder | null>;
  findManyByOwner(ownerId: string): Promise<Folder[]>;
  create(input: {
    ownerId: string;
    name: string;
    parentId: string | null;
  }): Promise<Folder>;
  update(
    id: string,
    data: { name?: string; sortOrder?: number },
  ): Promise<Folder>;
  updateParent(id: string, parentId: string | null): Promise<Folder>;
  delete(id: string): Promise<void>;
  findSubtree(ownerId: string, rootId: string): Promise<Folder[]>;
  findBreadcrumb(ownerId: string, id: string): Promise<Folder[]>;
};
