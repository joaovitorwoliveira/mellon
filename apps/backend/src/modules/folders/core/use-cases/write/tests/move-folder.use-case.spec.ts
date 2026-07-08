import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import type { Folder } from '@prisma/client';

import { moveFolderUseCase } from '../move-folder.use-case';

const row = (id: string, parentId: string | null = null): Folder => ({
  id,
  name: id,
  parentId,
  workspaceId: 'workspace-1',
  createdById: 'user-1',
  sortOrder: 0,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
});

describe('moveFolderUseCase', () => {
  it('moves a folder to root without a cycle check', async () => {
    const findById = jest.fn().mockResolvedValue(row('a', 'b'));
    const findSubtree = jest.fn();
    const findManyByParent = jest.fn().mockResolvedValue([]);
    const updateParent = jest.fn().mockResolvedValue(row('a', null));

    await moveFolderUseCase(
      { repository: { findById, findSubtree, findManyByParent, updateParent } },
      {
        workspaceId: 'workspace-1',
        id: 'a',
        parentId: null,
        actorUserId: 'user-1',
      },
    );

    expect(findSubtree).not.toHaveBeenCalled();
    expect(findManyByParent).toHaveBeenCalledWith('workspace-1', null);
    expect(updateParent).toHaveBeenCalledWith('a', null);
  });

  it('moves under a valid target that is not a descendant', async () => {
    const findById = jest.fn().mockResolvedValueOnce(row('a')).mockResolvedValueOnce(row('target'));
    const findSubtree = jest.fn().mockResolvedValue([row('a'), row('a-child', 'a')]);
    const findManyByParent = jest.fn().mockResolvedValue([]);
    const updateParent = jest.fn().mockResolvedValue(row('a', 'target'));

    await moveFolderUseCase(
      { repository: { findById, findSubtree, findManyByParent, updateParent } },
      {
        workspaceId: 'workspace-1',
        id: 'a',
        parentId: 'target',
        actorUserId: 'user-1',
      },
    );

    expect(updateParent).toHaveBeenCalledWith('a', 'target');
  });

  it('rejects moving a folder into itself', async () => {
    const updateParent = jest.fn();

    await expect(
      moveFolderUseCase(
        {
          repository: {
            findById: jest.fn().mockResolvedValue(row('a')),
            findSubtree: jest.fn(),
            findManyByParent: jest.fn(),
            updateParent,
          },
        },
        {
          workspaceId: 'workspace-1',
          id: 'a',
          parentId: 'a',
          actorUserId: 'user-1',
        },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(updateParent).not.toHaveBeenCalled();
  });

  it('rejects moving a folder into one of its descendants', async () => {
    const findById = jest
      .fn()
      .mockResolvedValueOnce(row('a'))
      .mockResolvedValueOnce(row('a-child', 'a'));
    const findSubtree = jest.fn().mockResolvedValue([row('a'), row('a-child', 'a')]);
    const updateParent = jest.fn();

    await expect(
      moveFolderUseCase(
        {
          repository: {
            findById,
            findSubtree,
            findManyByParent: jest.fn(),
            updateParent,
          },
        },
        {
          workspaceId: 'workspace-1',
          id: 'a',
          parentId: 'a-child',
          actorUserId: 'user-1',
        },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(updateParent).not.toHaveBeenCalled();
  });

  it('rejects when the target folder is missing', async () => {
    const findById = jest.fn().mockResolvedValueOnce(row('a')).mockResolvedValueOnce(null);

    await expect(
      moveFolderUseCase(
        {
          repository: {
            findById,
            findSubtree: jest.fn(),
            findManyByParent: jest.fn(),
            updateParent: jest.fn(),
          },
        },
        {
          workspaceId: 'workspace-1',
          id: 'a',
          parentId: 'gone',
          actorUserId: 'user-1',
        },
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects moving into a folder that already has a same-named sibling', async () => {
    const findById = jest.fn().mockResolvedValueOnce(row('a')).mockResolvedValueOnce(row('target'));
    const findSubtree = jest.fn().mockResolvedValue([row('a')]);
    const findManyByParent = jest.fn().mockResolvedValue([{ ...row('a', 'target'), id: 'other' }]);
    const updateParent = jest.fn();

    await expect(
      moveFolderUseCase(
        { repository: { findById, findSubtree, findManyByParent, updateParent } },
        {
          workspaceId: 'workspace-1',
          id: 'a',
          parentId: 'target',
          actorUserId: 'user-1',
        },
      ),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(updateParent).not.toHaveBeenCalled();
  });
});
