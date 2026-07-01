import { NotFoundException } from '@nestjs/common';
import type { File } from '@prisma/client';
import { RealtimeService } from '../../realtime/realtime.service';
import { FoldersService } from '../../folders/folders.service';
import { StorageService } from '../../../storage/storage.service';
import { FilesRepository } from '../files.repository';
import { FilesService } from '../files.service';

const file: File = {
  id: 'file-1',
  name: 'note.txt',
  type: 'TEXT',
  folderId: null,
  workspaceId: 'workspace-1',
  createdById: 'user-1',
  content: { text: '' },
  contentVersion: 1,
  sortOrder: 0,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

function makeService(
  repo: Partial<FilesRepository>,
  folders: Partial<FoldersService> = {},
) {
  const storage = {
    createPresignedGetUrl: jest.fn(),
    createPresignedPutUrl: jest.fn(),
    headObject: jest.fn(),
    deleteObject: jest.fn(),
    rejectInvalidObject: jest.fn(),
  } as unknown as StorageService;
  return new FilesService(
    repo as FilesRepository,
    folders as FoldersService,
    storage,
    { emitToWorkspace: jest.fn() } as unknown as RealtimeService,
  );
}

describe('FilesService', () => {
  it('create delegates and defaults content', async () => {
    const create = jest.fn().mockResolvedValue(file);
    const service = makeService({ create });

    const result = await service.create('workspace-1', 'user-1', {
      name: 'note.txt',
      type: 'TEXT',
    });

    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ content: { text: '' } }),
    );
    expect(result.id).toBe('file-1');
  });

  it('create rejects when the folder dependency throws', async () => {
    const create = jest.fn();
    const getFolder = jest
      .fn()
      .mockRejectedValue(new NotFoundException('Folder not found'));
    const service = makeService({ create }, { getFolder });

    await expect(
      service.create('workspace-1', 'user-1', {
        name: 'x',
        type: 'TEXT',
        folderId: 'gone',
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(create).not.toHaveBeenCalled();
  });

  it('getFile surfaces a not-found', async () => {
    const service = makeService({
      findById: jest.fn().mockResolvedValue(null),
    });

    await expect(service.getFile('workspace-1', 'gone')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
