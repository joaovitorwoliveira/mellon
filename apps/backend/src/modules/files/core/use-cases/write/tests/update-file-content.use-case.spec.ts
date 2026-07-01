import { ConflictException, NotFoundException } from '@nestjs/common';
import type { File } from '@prisma/client';
import { updateFileContentUseCase } from '../update-file-content.use-case';

const file: File = {
  id: 'file-1',
  name: 'note.txt',
  type: 'TEXT',
  folderId: null,
  workspaceId: 'workspace-1',
  createdById: 'user-1',
  content: { text: 'old' },
  contentVersion: 1,
  sortOrder: 0,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

describe('updateFileContentUseCase', () => {
  it('replaces the content of an owned file and emits an event', async () => {
    const findById = jest.fn().mockResolvedValue(file);
    const updateContent = jest.fn().mockResolvedValue({
      ...file,
      content: { text: 'new' },
      contentVersion: 2,
    });
    const emitEvent = jest.fn();

    const result = await updateFileContentUseCase(
      { repository: { findById, updateContent }, emitEvent },
      {
        workspaceId: 'workspace-1',
        id: 'file-1',
        content: { text: 'new' },
        expectedContentVersion: 1,
        actorUserId: 'user-1',
      },
    );

    expect(updateContent).toHaveBeenCalledWith('file-1', { text: 'new' }, 1);
    expect(result.content).toEqual({ text: 'new' });
    expect(emitEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'file.content.updated',
        fileId: 'file-1',
        contentVersion: 2,
      }),
    );
  });

  it('rejects a missing file', async () => {
    const updateContent = jest.fn();

    await expect(
      updateFileContentUseCase(
        {
          repository: {
            findById: jest.fn().mockResolvedValue(null),
            updateContent,
          },
        },
        {
          workspaceId: 'workspace-1',
          id: 'gone',
          content: { text: 'x' },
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
      content: { text: 'winner' },
      contentVersion: 2,
    };

    await expect(
      updateFileContentUseCase(
        {
          repository: {
            findById: jest
              .fn()
              .mockResolvedValueOnce(file)
              .mockResolvedValueOnce(staleWinner),
            updateContent: jest.fn().mockResolvedValue(null),
          },
          emitEvent,
        },
        {
          workspaceId: 'workspace-1',
          id: 'file-1',
          content: { text: 'new' },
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
          },
          emitEvent,
        },
        {
          workspaceId: 'workspace-1',
          id: 'file-1',
          content: { text: 'new' },
          expectedContentVersion: 0,
          actorUserId: 'user-1',
        },
      ),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(emitEvent).not.toHaveBeenCalled();
  });
});
