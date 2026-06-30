import { Injectable } from '@nestjs/common';
import type { User } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AuthRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }

  findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  create(input: { email: string; passwordHash: string }): Promise<User> {
    return this.prisma.user.create({ data: input });
  }

  updateProfile(
    id: string,
    data: { name?: string; avatarKey?: string | null },
  ): Promise<User> {
    return this.prisma.user.update({ where: { id }, data });
  }
}
