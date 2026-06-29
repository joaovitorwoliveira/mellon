import type { FileType, JsonValue } from '@mellon/shared';
import type { File } from '@prisma/client';

export type FileRecord = File;

export type FileRepositoryContract = {
  findById(ownerId: string, id: string): Promise<File | null>;
  findManyByOwner(ownerId: string, folderId?: string): Promise<File[]>;
  create(input: {
    ownerId: string;
    name: string;
    type: FileType;
    folderId: string | null;
    content: JsonValue;
  }): Promise<File>;
  update(
    id: string,
    data: { name?: string; sortOrder?: number },
  ): Promise<File>;
  updateFolder(id: string, folderId: string | null): Promise<File>;
  updateContent(id: string, content: JsonValue): Promise<File>;
  delete(id: string): Promise<void>;
};
