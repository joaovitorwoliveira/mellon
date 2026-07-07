import type { PrismaService } from '../../../prisma/prisma.service';
import { AuthRepository } from '../auth.repository';

describe('AuthRepository', () => {
  function makeRepo(user: { findUnique: jest.Mock; create: jest.Mock }) {
    return new AuthRepository({ user } as unknown as PrismaService);
  }

  it('findByEmail queries by unique email', async () => {
    const findUnique = jest.fn().mockResolvedValue(null);
    const repo = makeRepo({ findUnique, create: jest.fn() });

    await repo.findByEmail('a@b.com');

    expect(findUnique).toHaveBeenCalledWith({ where: { email: 'a@b.com' } });
  });

  it('create inserts the provided email and hash', async () => {
    const create = jest.fn().mockResolvedValue({});
    const repo = makeRepo({ findUnique: jest.fn(), create });

    await repo.create({ email: 'a@b.com', passwordHash: 'hashed', name: null });

    expect(create).toHaveBeenCalledWith({
      data: { email: 'a@b.com', passwordHash: 'hashed', name: null },
    });
  });
});
