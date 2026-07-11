import { Injectable } from '@nestjs/common';
import type { RepoConnection, SyncedFileState, SyncedFolderBinding } from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';
import type {
  CreateRepoConnectionRecord,
  CreateSyncedFileStateRecord,
  CreateSyncedFolderBindingRecord,
  RepoConnectionRepositoryContract,
  SyncedFolderBindingRepositoryContract,
} from './types';

@Injectable()
export class SyncRepository
  implements RepoConnectionRepositoryContract, SyncedFolderBindingRepositoryContract
{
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

  findBindingByFolderId(folderId: string): Promise<SyncedFolderBinding | null> {
    return this.prisma.syncedFolderBinding.findUnique({ where: { folderId } });
  }

  findBindingsByWorkspace(workspaceId: string): Promise<SyncedFolderBinding[]> {
    return this.prisma.syncedFolderBinding.findMany({
      where: { connection: { workspaceId } },
      orderBy: { createdAt: 'asc' },
    });
  }

  findFileStatesByWorkspace(workspaceId: string): Promise<SyncedFileState[]> {
    return this.prisma.syncedFileState.findMany({
      where: { binding: { connection: { workspaceId } } },
      orderBy: { createdAt: 'asc' },
    });
  }

  createBinding(input: CreateSyncedFolderBindingRecord): Promise<SyncedFolderBinding> {
    return this.prisma.syncedFolderBinding.create({ data: input });
  }

  createFileState(input: CreateSyncedFileStateRecord): Promise<SyncedFileState> {
    return this.prisma.syncedFileState.create({ data: input });
  }
}
