import { UnauthorizedException } from '@nestjs/common';
import type { User } from '@prisma/client';

import { updateMeUseCase, type UpdateMeDeps } from '../update-me.use-case';

const userRow: User = {
  id: 'user-1',
  email: 'a@b.com',
  passwordHash: 'hashed',
  emailVerifiedAt: null,
  name: 'Gandalf',
  avatarKey: null,
  role: 'USER',
  plan: 'FREE',
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-02T00:00:00.000Z'),
};

describe('updateMeUseCase', () => {
  it('updates name and clears avatar', async () => {
    const updated: User = {
      ...userRow,
      name: 'Mithrandir',
      avatarKey: null,
      updatedAt: new Date('2026-01-03T00:00:00.000Z'),
    };
    const deleteObject = jest.fn().mockResolvedValue(undefined);
    const deps: UpdateMeDeps = {
      repository: {
        findById: jest.fn().mockResolvedValue({
          ...userRow,
          avatarKey: 'avatars/user-1/old.png',
        }),
        updateProfile: jest.fn().mockResolvedValue(updated),
      },
      resolveAvatarUrl: jest.fn().mockResolvedValue(null),
      storage: { deleteObject },
    };

    const result = await updateMeUseCase(deps, 'user-1', {
      name: ' Mithrandir ',
      avatarKey: null,
    });

    expect(deleteObject).toHaveBeenCalledWith('avatars/user-1/old.png');
    expect(deps.repository.updateProfile).toHaveBeenCalledWith('user-1', {
      name: 'Mithrandir',
      avatarKey: null,
    });
    expect(result.name).toBe('Mithrandir');
    expect(result.avatarUrl).toBeNull();
  });

  it('rejects when the user no longer exists', async () => {
    const deps: UpdateMeDeps = {
      repository: {
        findById: jest.fn().mockResolvedValue(null),
        updateProfile: jest.fn(),
      },
      resolveAvatarUrl: jest.fn(),
    };

    await expect(updateMeUseCase(deps, 'gone', { name: 'Test' })).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});
