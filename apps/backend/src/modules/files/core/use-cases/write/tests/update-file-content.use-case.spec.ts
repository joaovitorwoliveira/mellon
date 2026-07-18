import { ConflictException, NotFoundException } from '@nestjs/common';
import type { File } from '@prisma/client';

import { updateFileContentUseCase } from '../update-file-content.use-case';

const file: File = {
  id: 'file-1',
  name: 'note.md',
  type: 'MARKDOWN',
  folderId: null,
  workspaceId: 'workspace-1',
  createdById: 'user-1',
  content: { markdown: 'old' },
  contentVersion: 1,
  searchText: 'old',
  sortOrder: 0,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

describe('updateFileContentUseCase', () => {
  it('replaces the content of an owned file and emits an event', async () => {
    const findById = jest.fn().mockResolvedValue(file);
    const updateContent = jest.fn().mockResolvedValue({
      ...file,
      content: { markdown: 'new' },
      contentVersion: 2,
    });
    const replaceSourceFileLinks = jest.fn();
    const emitEvent = jest.fn();

    const result = await updateFileContentUseCase(
      {
        repository: {
          findById,
          updateContent,
          findManyIdsInWorkspace: jest.fn().mockResolvedValue([]),
          replaceSourceFileLinks,
        },
        emitEvent,
      },
      {
        workspaceId: 'workspace-1',
        id: 'file-1',
        content: { markdown: 'new' },
        expectedContentVersion: 1,
        actorUserId: 'user-1',
      },
    );

    expect(updateContent).toHaveBeenCalledWith('file-1', { markdown: 'new' }, 1, 'new');
    expect(result.content).toEqual({ markdown: 'new' });
    expect(emitEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'file.content.updated',
        fileId: 'file-1',
        contentVersion: 2,
      }),
    );
  });

  it('syncs file links after a successful content update', async () => {
    const targetId = '00000000-0000-4000-8000-000000000020';
    const linked = {
      ...file,
      content: { markdown: `[Target](mellon://file/${targetId})` },
    };
    const findById = jest.fn().mockResolvedValue(file);
    const updateContent = jest.fn().mockResolvedValue({
      ...linked,
      contentVersion: 2,
    });
    const findManyIdsInWorkspace = jest.fn().mockResolvedValue([targetId]);
    const replaceSourceFileLinks = jest.fn();

    await updateFileContentUseCase(
      {
        repository: {
          findById,
          updateContent,
          findManyIdsInWorkspace,
          replaceSourceFileLinks,
        },
      },
      {
        workspaceId: 'workspace-1',
        id: 'file-1',
        content: linked.content,
        expectedContentVersion: 1,
        actorUserId: 'user-1',
      },
    );

    expect(replaceSourceFileLinks).toHaveBeenCalledWith('workspace-1', 'file-1', [targetId]);
  });

  it('rejects a missing file', async () => {
    const updateContent = jest.fn();

    await expect(
      updateFileContentUseCase(
        {
          repository: {
            findById: jest.fn().mockResolvedValue(null),
            updateContent,
            findManyIdsInWorkspace: jest.fn(),
            replaceSourceFileLinks: jest.fn(),
          },
        },
        {
          workspaceId: 'workspace-1',
          id: 'gone',
          content: { markdown: 'x' },
          expectedContentVersion: 1,
          actorUserId: 'user-1',
        },
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(updateContent).not.toHaveBeenCalled();
  });

  it('rejects a conflict lost at write time without emitting an event', async () => {
    const emitEvent = jest.fn();
    const staleWinner = {
      ...file,
      content: { markdown: 'winner' },
      contentVersion: 2,
    };

    await expect(
      updateFileContentUseCase(
        {
          repository: {
            findById: jest.fn().mockResolvedValueOnce(file).mockResolvedValueOnce(staleWinner),
            updateContent: jest.fn().mockResolvedValue(null),
            findManyIdsInWorkspace: jest.fn(),
            replaceSourceFileLinks: jest.fn(),
          },
          emitEvent,
        },
        {
          workspaceId: 'workspace-1',
          id: 'file-1',
          content: { markdown: 'new' },
          expectedContentVersion: 1,
          actorUserId: 'user-1',
        },
      ),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(emitEvent).not.toHaveBeenCalled();
  });

  it('rejects a stale content version without emitting an event', async () => {
    const emitEvent = jest.fn();

    await expect(
      updateFileContentUseCase(
        {
          repository: {
            findById: jest.fn().mockResolvedValue(file),
            updateContent: jest.fn(),
            findManyIdsInWorkspace: jest.fn(),
            replaceSourceFileLinks: jest.fn(),
          },
          emitEvent,
        },
        {
          workspaceId: 'workspace-1',
          id: 'file-1',
          content: { markdown: 'new' },
          expectedContentVersion: 0,
          actorUserId: 'user-1',
        },
      ),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(emitEvent).not.toHaveBeenCalled();
  });
});
