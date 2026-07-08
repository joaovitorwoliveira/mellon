import { Injectable } from '@nestjs/common';
import { Prisma, type Folder } from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';
import type { CreateSubtreeInput, CreateSubtreeResult, FolderRepositoryContract } from './types';

@Injectable()
export class FoldersRepository implements FolderRepositoryContract {
  constructor(private readonly prisma: PrismaService) {}

  findById(workspaceId: string, id: string): Promise<Folder | null> {
    return this.prisma.folder.findFirst({ where: { id, workspaceId } });
  }

  findManyByWorkspace(workspaceId: string): Promise<Folder[]> {
    return this.prisma.folder.findMany({
      where: { workspaceId },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
  }

  findManyByParent(workspaceId: string, parentId: string | null): Promise<Folder[]> {
    return this.prisma.folder.findMany({
      where: { workspaceId, parentId },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
  }

  create(input: {
    workspaceId: string;
    createdById: string;
    name: string;
    parentId: string | null;
  }): Promise<Folder> {
    return this.prisma.folder.create({ data: input });
  }

  update(id: string, data: { name?: string; sortOrder?: number }): Promise<Folder> {
    return this.prisma.folder.update({ where: { id }, data });
  }

  updateParent(id: string, parentId: string | null): Promise<Folder> {
    return this.prisma.folder.update({ where: { id }, data: { parentId } });
  }

  async delete(id: string): Promise<void> {
    await this.prisma.folder.delete({ where: { id } });
  }

  findSubtree(workspaceId: string, rootId: string): Promise<Folder[]> {
    return this.prisma.$queryRaw<Folder[]>(Prisma.sql`
      WITH RECURSIVE subtree AS (
        SELECT * FROM "Folder"
        WHERE id = ${rootId}::uuid AND "workspaceId" = ${workspaceId}::uuid
        UNION ALL
        SELECT f.* FROM "Folder" f
        JOIN subtree s ON f."parentId" = s.id
        WHERE f."workspaceId" = ${workspaceId}::uuid
      )
      SELECT * FROM subtree
    `);
  }

  findBreadcrumb(workspaceId: string, id: string): Promise<Folder[]> {
    return this.prisma.$queryRaw<Folder[]>(Prisma.sql`
      WITH RECURSIVE path AS (
        SELECT *, 0 AS depth FROM "Folder"
        WHERE id = ${id}::uuid AND "workspaceId" = ${workspaceId}::uuid
        UNION ALL
        SELECT f.*, p.depth + 1 FROM "Folder" f
        JOIN path p ON f.id = p."parentId"
        WHERE f."workspaceId" = ${workspaceId}::uuid
      )
      SELECT id, name, "parentId", "workspaceId", "createdById", "sortOrder", "createdAt", "updatedAt"
      FROM path
      ORDER BY depth DESC
    `);
  }

  createSubtree(input: CreateSubtreeInput): Promise<CreateSubtreeResult> {
    return this.prisma.$transaction(async (tx) => {
      const root = await tx.folder.create({
        data: {
          workspaceId: input.workspaceId,
          createdById: input.createdById,
          name: input.rootName,
          parentId: input.rootParentId,
        },
      });

      const idMap: Record<string, string> = { [input.rootId]: root.id };
      const remaining = [...input.descendants];
      while (remaining.length > 0) {
        const index = remaining.findIndex((node) => idMap[node.parentId] !== undefined);
        if (index === -1) {
          throw new Error('Folder subtree contains a descendant whose parent was not cloned');
        }
        const [node] = remaining.splice(index, 1);
        const created = await tx.folder.create({
          data: {
            workspaceId: input.workspaceId,
            createdById: input.createdById,
            name: node.name,
            parentId: idMap[node.parentId],
          },
        });
        idMap[node.id] = created.id;
      }

      return { root, idMap };
    });
  }
}
