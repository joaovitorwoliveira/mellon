import { Injectable } from '@nestjs/common';
import type {
  OAuthProvider,
  User,
  VerificationToken,
  VerificationTokenPurpose,
} from '@prisma/client';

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

  findPlansByIds(ids: string[]): Promise<Pick<User, 'id' | 'plan'>[]> {
    if (ids.length === 0) return Promise.resolve([]);
    return this.prisma.user.findMany({
      where: { id: { in: ids } },
      select: { id: true, plan: true },
    });
  }

  create(input: { email: string; passwordHash: string; name: string | null }): Promise<User> {
    return this.prisma.user.create({ data: input });
  }

  markEmailVerified(id: string): Promise<User> {
    return this.prisma.user.update({
      where: { id },
      data: { emailVerifiedAt: new Date() },
    });
  }

  createOAuthUser(input: { email: string; name: string | null }): Promise<User> {
    return this.prisma.user.create({
      data: {
        email: input.email.toLowerCase(),
        name: input.name,
        passwordHash: null,
        emailVerifiedAt: new Date(),
      },
    });
  }

  findOAuthAccount(
    provider: OAuthProvider,
    providerAccountId: string,
  ): Promise<{ userId: string } | null> {
    return this.prisma.oAuthAccount.findUnique({
      where: {
        provider_providerAccountId: { provider, providerAccountId },
      },
      select: { userId: true },
    });
  }

  findOAuthProvidersByUserId(userId: string): Promise<OAuthProvider[]> {
    return this.prisma.oAuthAccount
      .findMany({
        where: { userId },
        select: { provider: true },
      })
      .then((accounts) => accounts.map((account) => account.provider));
  }

  async linkOAuthAccount(input: {
    userId: string;
    provider: OAuthProvider;
    providerAccountId: string;
  }): Promise<void> {
    await this.prisma.oAuthAccount.create({ data: input });
  }

  updateProfile(id: string, data: { name?: string; avatarKey?: string | null }): Promise<User> {
    return this.prisma.user.update({ where: { id }, data });
  }

  updateEmail(id: string, email: string): Promise<User> {
    return this.prisma.user.update({
      where: { id },
      data: { email: email.toLowerCase(), emailVerifiedAt: new Date() },
    });
  }

  updatePasswordHash(id: string, passwordHash: string): Promise<User> {
    return this.prisma.user.update({
      where: { id },
      data: { passwordHash },
    });
  }

  createVerificationToken(input: {
    userId: string;
    tokenHash: string;
    purpose: VerificationTokenPurpose;
    payload: string | null;
    expiresAt: Date;
  }): Promise<VerificationToken> {
    return this.prisma.verificationToken.create({ data: input });
  }

  findVerificationTokenByHash(
    tokenHash: string,
    purpose: VerificationTokenPurpose,
  ): Promise<VerificationToken | null> {
    return this.prisma.verificationToken.findFirst({
      where: {
        tokenHash,
        purpose,
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
    });
  }

  async markVerificationTokenUsed(id: string): Promise<void> {
    await this.prisma.verificationToken.update({
      where: { id },
      data: { usedAt: new Date() },
    });
  }
}
