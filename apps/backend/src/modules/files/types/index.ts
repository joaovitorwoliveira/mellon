import type { File } from '@prisma/client';

import type { FileSearchResult, FileType, JsonValue } from '@mellon/shared';

export type FileRecord = File;
export type FileListRecord = Omit<File, 'content'>;

export type FileRepositoryContract = {
  findById(workspaceId: string, id: string): Promise<File | null>;
  findManyByIds(workspaceId: string, ids: string[]): Promise<File[]>;
  findManyByWorkspace(workspaceId: string, folderId?: string | null): Promise<FileListRecord[]>;
  findManyIdsInWorkspace(workspaceId: string, ids: string[]): Promise<string[]>;
  findBacklinkSources(workspaceId: string, targetFileId: string): Promise<FileListRecord[]>;
  countInWorkspace(workspaceId: string): Promise<number>;
  countInFolderSubtree(workspaceId: string, rootFolderId: string): Promise<number>;
  create(input: {
    workspaceId: string;
    createdById: string;
    name: string;
    type: FileType;
    folderId: string | null;
    content: JsonValue;
    searchText: string;
  }): Promise<File>;
  update(
    id: string,
    data: { name?: string; sortOrder?: number; type?: FileType; searchText?: string },
  ): Promise<File>;
  updateFolder(id: string, folderId: string | null): Promise<File>;
  updateContent(
    id: string,
    content: JsonValue,
    expectedContentVersion: number,
    searchText: string,
  ): Promise<File | null>;
  updateCanvasContent(id: string, content: JsonValue, searchText: string): Promise<File>;
  delete(id: string): Promise<void>;
  replaceSourceFileLinks(
    workspaceId: string,
    sourceFileId: string,
    targetFileIds: string[],
  ): Promise<void>;
  findAllAssetBearingContents(): Promise<{ content: JsonValue }[]>;
  searchByWorkspace(workspaceId: string, query: string, limit: number): Promise<FileSearchResult[]>;
};
