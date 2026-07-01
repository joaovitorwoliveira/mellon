import { UnauthorizedException } from '@nestjs/common';
import type { VerificationToken } from '@prisma/client';

import { hashToken } from '../../helpers/verification-token.helper';

export type ResetPasswordDeps = {
  repository: {
    findVerificationTokenByHash: (
      tokenHash: string,
      purpose: 'PASSWORD_RESET',
    ) => Promise<VerificationToken | null>;
    updatePasswordHash: (id: string, passwordHash: string) => Promise<unknown>;
    markVerificationTokenUsed: (id: string) => Promise<void>;
  };
  hashPassword: (plain: string) => Promise<string>;
};

export type ResetPasswordInput = {
  token: string;
  newPassword: string;
};

export async function resetPasswordUseCase(
  deps: ResetPasswordDeps,
  input: ResetPasswordInput,
): Promise<void> {
  const record = await deps.repository.findVerificationTokenByHash(
    hashToken(input.token),
    'PASSWORD_RESET',
  );
  if (!record) {
    throw new UnauthorizedException('Invalid or expired reset link');
  }

  const passwordHash = await deps.hashPassword(input.newPassword);
  await deps.repository.updatePasswordHash(record.userId, passwordHash);
  await deps.repository.markVerificationTokenUsed(record.id);
}
