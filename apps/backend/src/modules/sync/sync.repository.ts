import { Injectable } from '@nestjs/common';
import type {
  DivergenceKind,
  RepoConnection,
  SyncedFileState,
  SyncedFolderBinding,
  WritebackPr,
  WritebackPrStatus,
} from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';
import type {
  AttachWritebackFileStateEntry,
  CreateRepoConnectionRecord,
  CreateSyncedFileStateRecord,
  CreateSyncedFolderBindingRecord,
  CreateWritebackPrRecord,
  RepoConnectionRepositoryContract,
  SyncedFolderBindingRepositoryContract,
  SyncFileStateRecord,
} from './types';

const DIVERGENCE_NONE: DivergenceKind = 'NONE';
const WRITEBACK_PR_STATUS_OPEN: WritebackPrStatus = 'OPEN';
const WRITEBACK_PR_STATUS_MERGED: WritebackPrStatus = 'MERGED';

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

  findByInstallationAndRepo(
    installationId: number,
    repoFullName: string,
  ): Promise<RepoConnection | null> {
    return this.prisma.repoConnection.findFirst({ where: { installationId, repoFullName } });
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

  findWritebackPrById(id: string): Promise<WritebackPr | null> {
    return this.prisma.writebackPr.findUnique({ where: { id } });
  }

  findWritebackPrsByIds(ids: string[]): Promise<WritebackPr[]> {
    if (ids.length === 0) {
      return Promise.resolve([]);
    }
    return this.prisma.writebackPr.findMany({ where: { id: { in: ids } } });
  }

  findOpenWritebackPrsByBinding(bindingId: string): Promise<WritebackPr[]> {
    return this.prisma.writebackPr.findMany({
      where: { bindingId, status: WRITEBACK_PR_STATUS_OPEN },
      orderBy: { createdAt: 'asc' },
    });
  }

  findWritebackPrByConnectionAndNumber(
    connectionId: string,
    number: number,
  ): Promise<WritebackPr | null> {
    return this.prisma.writebackPr.findFirst({
      where: { number, binding: { repoConnectionId: connectionId } },
    });
  }

  findFileStatesByWritebackPr(writebackPrId: string): Promise<SyncedFileState[]> {
    return this.prisma.syncedFileState.findMany({ where: { writebackPrId } });
  }

  createWritebackPr(input: CreateWritebackPrRecord): Promise<WritebackPr> {
    return this.prisma.writebackPr.create({ data: input });
  }

  async attachFileStatesToWritebackPr(
    writebackPrId: string,
    entries: AttachWritebackFileStateEntry[],
  ): Promise<void> {
    await this.prisma.$transaction(
      entries.map((entry) =>
        this.prisma.syncedFileState.update({
          where: { fileId: entry.fileId },
          data: { writebackPrId, writebackContentVersion: entry.contentVersion },
        }),
      ),
    );
  }

  async clearFileStateWriteback(fileId: string): Promise<void> {
    await this.prisma.syncedFileState.update({
      where: { fileId },
      data: { writebackPrId: null, writebackContentVersion: null },
    });
  }

  async markWritebackPrMerged(id: string): Promise<void> {
    await this.prisma.writebackPr.update({
      where: { id },
      data: { status: WRITEBACK_PR_STATUS_MERGED },
    });
  }

  async deleteFileState(fileId: string): Promise<void> {
    await this.prisma.syncedFileState.deleteMany({ where: { fileId } });
  }
}
