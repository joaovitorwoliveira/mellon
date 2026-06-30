import { UnauthorizedException } from '@nestjs/common';
import type { User } from '@prisma/client';
import { updateMeUseCase, type UpdateMeDeps } from '../update-me.use-case';

const userRow: User = {
  id: 'user-1',
  email: 'a@b.com',
  passwordHash: 'hashed',
  name: 'Gandalf',
  avatarUrl: null,
  role: 'USER',
  plan: 'FREE',
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-02T00:00:00.000Z'),
};

describe('updateMeUseCase', () => {
  it('updates name and avatar', async () => {
    const updated: User = {
      ...userRow,
      name: 'Mithrandir',
      avatarUrl: 'data:image/png;base64,abc',
      updatedAt: new Date('2026-01-03T00:00:00.000Z'),
    };
    const deps: UpdateMeDeps = {
      repository: {
        findById: jest.fn().mockResolvedValue(userRow),
        updateProfile: jest.fn().mockResolvedValue(updated),
      },
    };

    const result = await updateMeUseCase(deps, 'user-1', {
      name: ' Mithrandir ',
      avatarUrl: 'data:image/png;base64,abc',
    });

    expect(deps.repository.updateProfile).toHaveBeenCalledWith('user-1', {
      name: 'Mithrandir',
      avatarUrl: 'data:image/png;base64,abc',
    });
    expect(result.name).toBe('Mithrandir');
    expect(result.avatarUrl).toBe('data:image/png;base64,abc');
  });

  it('rejects when the user no longer exists', async () => {
    const deps: UpdateMeDeps = {
      repository: {
        findById: jest.fn().mockResolvedValue(null),
        updateProfile: jest.fn(),
      },
    };

    await expect(
      updateMeUseCase(deps, 'gone', { name: 'Test' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
