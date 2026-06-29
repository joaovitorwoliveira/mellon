import { Injectable } from '@nestjs/common';
import { Prisma, type Folder } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import type { FolderRepositoryContract } from './types';

@Injectable()
export class FoldersRepository implements FolderRepositoryContract {
  constructor(private readonly prisma: PrismaService) {}

  findById(ownerId: string, id: string): Promise<Folder | null> {
    return this.prisma.folder.findFirst({ where: { id, ownerId } });
  }

  findManyByOwner(ownerId: string): Promise<Folder[]> {
    return this.prisma.folder.findMany({
      where: { ownerId },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
  }

  create(input: {
    ownerId: string;
    name: string;
    parentId: string | null;
  }): Promise<Folder> {
    return this.prisma.folder.create({ data: input });
  }

  update(
    id: string,
    data: { name?: string; sortOrder?: number },
  ): Promise<Folder> {
    return this.prisma.folder.update({ where: { id }, data });
  }

  updateParent(id: string, parentId: string | null): Promise<Folder> {
    return this.prisma.folder.update({ where: { id }, data: { parentId } });
  }

  async delete(id: string): Promise<void> {
    await this.prisma.folder.delete({ where: { id } });
  }

  findSubtree(ownerId: string, rootId: string): Promise<Folder[]> {
    return this.prisma.$queryRaw<Folder[]>(Prisma.sql`
      WITH RECURSIVE subtree AS (
        SELECT * FROM "Folder"
        WHERE id = ${rootId}::uuid AND "ownerId" = ${ownerId}::uuid
        UNION ALL
        SELECT f.* FROM "Folder" f
        JOIN subtree s ON f."parentId" = s.id
        WHERE f."ownerId" = ${ownerId}::uuid
      )
      SELECT * FROM subtree
    `);
  }

  findBreadcrumb(ownerId: string, id: string): Promise<Folder[]> {
    return this.prisma.$queryRaw<Folder[]>(Prisma.sql`
      WITH RECURSIVE path AS (
        SELECT *, 0 AS depth FROM "Folder"
        WHERE id = ${id}::uuid AND "ownerId" = ${ownerId}::uuid
        UNION ALL
        SELECT f.*, p.depth + 1 FROM "Folder" f
        JOIN path p ON f.id = p."parentId"
        WHERE f."ownerId" = ${ownerId}::uuid
      )
      SELECT id, name, "parentId", "ownerId", "sortOrder", "createdAt", "updatedAt"
      FROM path
      ORDER BY depth DESC
    `);
  }
}
