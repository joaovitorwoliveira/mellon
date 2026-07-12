import { Injectable } from '@nestjs/common';
import type {
  DivergenceKind,
  RepoConnection,
  SyncedFileState,
  SyncedFolderBinding,
} from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';
import type {
  CreateRepoConnectionRecord,
  CreateSyncedFileStateRecord,
  CreateSyncedFolderBindingRecord,
  RepoConnectionRepositoryContract,
  SyncedFolderBindingRepositoryContract,
  SyncFileStateRecord,
} from './types';

const DIVERGENCE_NONE: DivergenceKind = 'NONE';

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

  findByInstallation(installationId: number): Promise<RepoConnection[]> {
    return this.prisma.repoConnection.findMany({ where: { installationId } });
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

  findBindingByWorkspaceAndId(
    workspaceId: string,
    id: string,
  ): Promise<SyncedFolderBinding | null> {
    return this.prisma.syncedFolderBinding.findFirst({
      where: { id, connection: { workspaceId } },
    });
  }

  findBindingsByWorkspace(workspaceId: string): Promise<SyncedFolderBinding[]> {
    return this.prisma.syncedFolderBinding.findMany({
      where: { connection: { workspaceId } },
      orderBy: { createdAt: 'asc' },
    });
  }

  findBindingsByConnection(connectionId: string): Promise<SyncedFolderBinding[]> {
    return this.prisma.syncedFolderBinding.findMany({
      where: { repoConnectionId: connectionId },
      orderBy: { createdAt: 'asc' },
    });
  }

  findFileStatesByWorkspace(workspaceId: string): Promise<SyncedFileState[]> {
    return this.prisma.syncedFileState.findMany({
      where: { binding: { connection: { workspaceId } } },
      orderBy: { createdAt: 'asc' },
    });
  }

  findFileStatesByBinding(bindingId: string): Promise<SyncedFileState[]> {
    return this.prisma.syncedFileState.findMany({
      where: { bindingId },
      orderBy: { createdAt: 'asc' },
    });
  }

  findFileStateByFileId(workspaceId: string, fileId: string): Promise<SyncedFileState | null> {
    return this.prisma.syncedFileState.findFirst({
      where: { fileId, binding: { connection: { workspaceId } } },
    });
  }

  createBinding(input: CreateSyncedFolderBindingRecord): Promise<SyncedFolderBinding> {
    return this.prisma.syncedFolderBinding.create({ data: input });
  }

  createFileState(input: CreateSyncedFileStateRecord): Promise<SyncedFileState> {
    return this.prisma.syncedFileState.create({ data: input });
  }

  async syncFileState(fileId: string, data: SyncFileStateRecord): Promise<void> {
    await this.prisma.syncedFileState.update({
      where: { fileId },
      data: {
        tipSha: data.tipSha,
        syncedContentVersion: data.syncedContentVersion,
        divergence: DIVERGENCE_NONE,
      },
    });
  }

  async markFileStateDivergence(fileId: string, divergence: DivergenceKind): Promise<void> {
    await this.prisma.syncedFileState.update({ where: { fileId }, data: { divergence } });
  }

  async deleteBinding(id: string): Promise<void> {
    await this.prisma.syncedFolderBinding.delete({ where: { id } });
  }
}
