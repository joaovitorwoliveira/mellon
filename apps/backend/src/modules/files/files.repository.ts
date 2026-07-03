import { Injectable } from '@nestjs/common';
import { Prisma, type File } from '@prisma/client';

import type { FileType, JsonValue } from '@mellon/shared';

import { PrismaService } from '../../prisma/prisma.service';
import type { FileRepositoryContract } from './types';

@Injectable()
export class FilesRepository implements FileRepositoryContract {
  constructor(private readonly prisma: PrismaService) {}

  findById(workspaceId: string, id: string): Promise<File | null> {
    return this.prisma.file.findFirst({ where: { id, workspaceId } });
  }

  findManyByWorkspace(workspaceId: string, folderId?: string): Promise<File[]> {
    return this.prisma.file.findMany({
      where: {
        workspaceId,
        ...(folderId === undefined ? {} : { folderId }),
      },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
  }

  create(input: {
    workspaceId: string;
    createdById: string;
    name: string;
    type: FileType;
    folderId: string | null;
    content: JsonValue;
  }): Promise<File> {
    return this.prisma.file.create({
      data: {
        workspaceId: input.workspaceId,
        createdById: input.createdById,
        name: input.name,
        type: input.type,
        folderId: input.folderId,
        content: input.content as Prisma.InputJsonValue,
      },
    });
  }

  update(id: string, data: { name?: string; sortOrder?: number; type?: FileType }): Promise<File> {
    return this.prisma.file.update({ where: { id }, data });
  }

  updateFolder(id: string, folderId: string | null): Promise<File> {
    return this.prisma.file.update({ where: { id }, data: { folderId } });
  }

  async updateContent(
    id: string,
    content: JsonValue,
    expectedContentVersion: number,
  ): Promise<File | null> {
    const rows = await this.prisma.$queryRaw<File[]>(Prisma.sql`
      UPDATE "File"
      SET content = ${JSON.stringify(content)}::jsonb,
          "contentVersion" = "contentVersion" + 1,
          "updatedAt" = now()
      WHERE id = ${id}::uuid AND "contentVersion" = ${expectedContentVersion}
      RETURNING *
    `);
    return rows[0] ?? null;
  }

  async delete(id: string): Promise<void> {
    await this.prisma.file.delete({ where: { id } });
  }

  findAllAssetBearingContents(): Promise<{ content: JsonValue }[]> {
    return this.prisma.file.findMany({
      where: { type: { in: ['CANVAS', 'NOTE'] } },
      select: { content: true, type: true },
    }) as Promise<{ content: JsonValue }[]>;
  }
}
