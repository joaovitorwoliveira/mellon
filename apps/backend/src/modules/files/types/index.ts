import type { FileType, JsonValue } from '@mellon/shared';
import type { File } from '@prisma/client';

export type FileRecord = File;

export type FileRepositoryContract = {
  findById(workspaceId: string, id: string): Promise<File | null>;
  findManyByWorkspace(workspaceId: string, folderId?: string): Promise<File[]>;
  create(input: {
    workspaceId: string;
    createdById: string;
    name: string;
    type: FileType;
    folderId: string | null;
    content: JsonValue;
  }): Promise<File>;
  update(
    id: string,
    data: { name?: string; sortOrder?: number; type?: FileType },
  ): Promise<File>;
  updateFolder(id: string, folderId: string | null): Promise<File>;
  updateContent(
    id: string,
    content: JsonValue,
    expectedContentVersion: number,
  ): Promise<File | null>;
  delete(id: string): Promise<void>;
  findAllCanvasContents(): Promise<{ content: JsonValue }[]>;
};
