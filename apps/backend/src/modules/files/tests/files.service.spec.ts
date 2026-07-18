import { NotFoundException } from '@nestjs/common';
import type { File } from '@prisma/client';

import { StorageService } from '../../../storage/storage.service';
import { AuthService } from '../../auth/auth.service';
import { FoldersService } from '../../folders/folders.service';
import { RealtimeService } from '../../realtime/realtime.service';
import { WorkspacesService } from '../../workspaces/workspaces.service';
import { FilesRepository } from '../files.repository';
import { FilesService } from '../files.service';

const file: File = {
  id: 'file-1',
  name: 'note.md',
  type: 'MARKDOWN',
  folderId: null,
  workspaceId: 'workspace-1',
  createdById: 'user-1',
  content: { markdown: '' },
  contentVersion: 1,
  searchText: null,
  sortOrder: 0,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

function makeService(repo: Partial<FilesRepository>, folders: Partial<FoldersService> = {}) {
  const storage = {
    createPresignedGetUrl: jest.fn(),
    createPresignedPutUrl: jest.fn(),
    headObject: jest.fn(),
    deleteObject: jest.fn(),
    rejectInvalidObject: jest.fn(),
  } as unknown as StorageService;
  const workspacesService = {
    findById: jest.fn().mockResolvedValue({ ownerId: 'owner-1' }),
  } as unknown as WorkspacesService;
  const authService = {
    findPlanById: jest.fn().mockResolvedValue('FREE'),
  } as unknown as AuthService;
  return new FilesService(
    {
      countInWorkspace: jest.fn().mockResolvedValue(0),
      countInFolderSubtree: jest.fn().mockResolvedValue(0),
      ...repo,
    } as FilesRepository,
    folders as FoldersService,
    storage,
    { emitToWorkspace: jest.fn() } as unknown as RealtimeService,
    workspacesService,
    authService,
  );
}

describe('FilesService', () => {
  it('create delegates and defaults content', async () => {
    const create = jest.fn().mockResolvedValue(file);
    const findManyByWorkspace = jest.fn().mockResolvedValue([]);
    const service = makeService({ create, findManyByWorkspace });

    const result = await service.create('workspace-1', 'user-1', {
      name: 'note.md',
      type: 'MARKDOWN',
    });

    expect(create).toHaveBeenCalledWith(expect.objectContaining({ content: { markdown: '' } }));
    expect(result.id).toBe('file-1');
  });

  it('create rejects when the folder dependency throws', async () => {
    const create = jest.fn();
    const getFolder = jest.fn().mockRejectedValue(new NotFoundException('Folder not found'));
    const service = makeService({ create }, { getFolder });

    await expect(
      service.create('workspace-1', 'user-1', {
        name: 'x.md',
        type: 'MARKDOWN',
        folderId: 'gone',
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(create).not.toHaveBeenCalled();
  });

  it('getFile surfaces a not-found', async () => {
    const service = makeService({
      findById: jest.fn().mockResolvedValue(null),
    });

    await expect(service.getFile('workspace-1', 'gone')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('duplicate builds a copy name and creates it beside the original', async () => {
    const findById = jest.fn().mockResolvedValue(file);
    const findManyByWorkspace = jest.fn().mockResolvedValue([file]);
    const create = jest.fn().mockResolvedValue({ ...file, id: 'file-2', name: 'note_copy.md' });
    const service = makeService({ findById, findManyByWorkspace, create });

    const result = await service.duplicate('workspace-1', 'file-1', 'user-1');

    expect(result.name).toBe('note_copy.md');
  });

  it('duplicateFolder delegates the subtree clone to FoldersService', async () => {
    const cloneSubtreeStructure = jest.fn().mockResolvedValue({
      root: {
        id: 'root-copy',
        name: 'Docs_copy',
        parentId: null,
        sortOrder: 0,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
      idMap: { root: 'root-copy' },
    });
    const deleteSubtree = jest.fn();
    const findManyByWorkspace = jest.fn().mockResolvedValue([]);
    const service = makeService({ findManyByWorkspace }, { cloneSubtreeStructure, deleteSubtree });

    const result = await service.duplicateFolder('workspace-1', 'root', 'user-1');

    expect(cloneSubtreeStructure).toHaveBeenCalledWith('workspace-1', 'root', 'user-1');
    expect(result.name).toBe('Docs_copy');
    expect(deleteSubtree).not.toHaveBeenCalled();
  });
});
