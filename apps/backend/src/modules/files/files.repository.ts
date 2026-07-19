import { Injectable } from '@nestjs/common';
import { Prisma, type File } from '@prisma/client';

import {
  SEARCH_HIGHLIGHT_START,
  SEARCH_HIGHLIGHT_STOP,
  type FileSearchResult,
  type FileType,
  type JsonValue,
} from '@mellon/shared';

import { PrismaService } from '../../prisma/prisma.service';
import type { FileListRecord, FileRepositoryContract } from './types';

const SNIPPET_OPTIONS = `StartSel=${SEARCH_HIGHLIGHT_START}, StopSel=${SEARCH_HIGHLIGHT_STOP}, MaxWords=25, MinWords=10, MaxFragments=1`;

@Injectable()
export class FilesRepository implements FileRepositoryContract {
  constructor(private readonly prisma: PrismaService) {}

  findById(workspaceId: string, id: string): Promise<File | null> {
    return this.prisma.file.findFirst({ where: { id, workspaceId } });
  }

  findManyByIds(workspaceId: string, ids: string[]): Promise<File[]> {
    if (ids.length === 0) return Promise.resolve([]);
    return this.prisma.file.findMany({ where: { workspaceId, id: { in: ids } } });
  }

  findManyByWorkspace(workspaceId: string, folderId?: string | null): Promise<FileListRecord[]> {
    return this.prisma.file.findMany({
      where: {
        workspaceId,
        ...(folderId === undefined ? {} : { folderId }),
      },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      omit: { content: true },
    });
  }

  async findManyIdsInWorkspace(workspaceId: string, ids: string[]): Promise<string[]> {
    if (ids.length === 0) return [];
    const rows = await this.prisma.file.findMany({
      where: { workspaceId, id: { in: ids } },
      select: { id: true },
    });
    return rows.map((row) => row.id);
  }

  findBacklinkSources(workspaceId: string, targetFileId: string): Promise<FileListRecord[]> {
    return this.prisma.file.findMany({
      where: {
        workspaceId,
        outgoingLinks: { some: { targetFileId } },
      },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      omit: { content: true },
    });
  }

  countInWorkspace(workspaceId: string): Promise<number> {
    return this.prisma.file.count({ where: { workspaceId } });
  }

  countInFolderSubtree(workspaceId: string, rootFolderId: string): Promise<number> {
    return this.prisma
      .$queryRaw<{ count: bigint }[]>(
        Prisma.sql`
      WITH RECURSIVE subtree AS (
        SELECT id FROM "Folder"
        WHERE id = ${rootFolderId}::uuid AND "workspaceId" = ${workspaceId}::uuid
        UNION ALL
        SELECT f.id FROM "Folder" f
        JOIN subtree s ON f."parentId" = s.id
        WHERE f."workspaceId" = ${workspaceId}::uuid
      )
      SELECT COUNT(*)::bigint AS count
      FROM "File"
      WHERE "workspaceId" = ${workspaceId}::uuid
        AND "folderId" IN (SELECT id FROM subtree)
    `,
      )
      .then((rows) => Number(rows[0]?.count ?? 0));
  }

  create(input: {
    workspaceId: string;
    createdById: string;
    name: string;
    type: FileType;
    folderId: string | null;
    content: JsonValue;
    searchText: string;
  }): Promise<File> {
    return this.prisma.file.create({
      data: {
        workspaceId: input.workspaceId,
        createdById: input.createdById,
        name: input.name,
        type: input.type,
        folderId: input.folderId,
        content: input.content as Prisma.InputJsonValue,
        searchText: input.searchText,
      },
    });
  }

  update(
    id: string,
    data: { name?: string; sortOrder?: number; type?: FileType; searchText?: string },
  ): Promise<File> {
    return this.prisma.file.update({ where: { id }, data });
  }

  updateFolder(id: string, folderId: string | null): Promise<File> {
    return this.prisma.file.update({ where: { id }, data: { folderId } });
  }

  async updateContent(
    id: string,
    content: JsonValue,
    expectedContentVersion: number,
    searchText: string,
  ): Promise<File | null> {
    const rows = await this.prisma.$queryRaw<File[]>(Prisma.sql`
      UPDATE "File"
      SET content = ${JSON.stringify(content)}::jsonb,
          "searchText" = ${searchText},
          "contentVersion" = "contentVersion" + 1,
          "updatedAt" = now()
      WHERE id = ${id}::uuid AND "contentVersion" = ${expectedContentVersion}
      RETURNING id, name, type, "folderId", "workspaceId", "createdById", content,
                "contentVersion", "sortOrder", "searchText", "createdAt", "updatedAt"
    `);
    return rows[0] ?? null;
  }

  updateCanvasContent(id: string, content: JsonValue, searchText: string): Promise<File> {
    return this.prisma.file.update({
      where: { id },
      data: {
        content: content as Prisma.InputJsonValue,
        searchText,
        contentVersion: { increment: 1 },
      },
    });
  }

  async delete(id: string): Promise<void> {
    await this.prisma.file.delete({ where: { id } });
  }

  async replaceSourceFileLinks(
    workspaceId: string,
    sourceFileId: string,
    targetFileIds: string[],
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.fileLink.deleteMany({ where: { sourceFileId } });
      if (targetFileIds.length === 0) return;
      await tx.fileLink.createMany({
        data: targetFileIds.map((targetFileId) => ({
          workspaceId,
          sourceFileId,
          targetFileId,
        })),
      });
    });
  }

  findAllAssetBearingContents(): Promise<{ content: JsonValue }[]> {
    return this.prisma.file.findMany({
      where: { type: { in: ['CANVAS', 'NOTE'] } },
      select: { content: true, type: true },
    }) as Promise<{ content: JsonValue }[]>;
  }

  async searchByWorkspace(
    workspaceId: string,
    query: string,
    limit: number,
  ): Promise<FileSearchResult[]> {
    const rows = await this.prisma.$queryRaw<
      { id: string; name: string; type: FileType; folderId: string | null; snippet: string }[]
    >(Prisma.sql`
      SELECT
        id,
        name,
        type,
        "folderId",
        ts_headline(
          'english',
          coalesce("searchText", ''),
          websearch_to_tsquery('english', ${query}),
          ${SNIPPET_OPTIONS}
        ) AS snippet
      FROM "File"
      WHERE "workspaceId" = ${workspaceId}::uuid
        AND "searchVector" @@ websearch_to_tsquery('english', ${query})
      ORDER BY ts_rank_cd("searchVector", websearch_to_tsquery('english', ${query})) DESC,
               "updatedAt" DESC
      LIMIT ${limit}
    `);

    return rows.map((row) => ({
      fileId: row.id,
      name: row.name,
      type: row.type,
      folderId: row.folderId,
      snippet: row.snippet,
    }));
  }
}
