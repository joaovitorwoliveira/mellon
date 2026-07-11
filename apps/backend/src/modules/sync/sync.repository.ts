import { Injectable } from '@nestjs/common';
import type { RepoConnection } from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';
import type { CreateRepoConnectionRecord, RepoConnectionRepositoryContract } from './types';

@Injectable()
export class SyncRepository implements RepoConnectionRepositoryContract {
  constructor(private readonly prisma: PrismaService) {}

  findManyByWorkspace(workspaceId: string): Promise<RepoConnection[]> {
    return this.prisma.repoConnection.findMany({
      where: { workspaceId },
      orderBy: { createdAt: 'asc' },
    });
  }

  findByWorkspaceAndRepo(
    workspaceId: string,
    repoFullName: string,
  ): Promise<RepoConnection | null> {
    return this.prisma.repoConnection.findFirst({ where: { workspaceId, repoFullName } });
  }

  findByWorkspaceAndId(workspaceId: string, id: string): Promise<RepoConnection | null> {
    return this.prisma.repoConnection.findFirst({ where: { id, workspaceId } });
  }

  create(input: CreateRepoConnectionRecord): Promise<RepoConnection> {
    return this.prisma.repoConnection.create({ data: input });
  }

  async delete(id: string): Promise<void> {
    await this.prisma.repoConnection.delete({ where: { id } });
  }
}
