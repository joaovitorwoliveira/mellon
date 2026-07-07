import { ConflictException } from '@nestjs/common';
import type { User } from '@prisma/client';

import type { AuthResponse } from '@mellon/shared';

import { welcomeWithVerification } from '../../../../../mail/core/templates/welcome.template';
import type { MailMessage } from '../../../../../mail/types';
import type { RegisterDto } from '../../../dtos/register.dto';
import type { SignToken } from '../../../types';
import { toAuthUser } from '../../helpers/to-auth-user.helper';
import {
  createRawToken,
  hashToken,
  verificationTokenExpiresAt,
} from '../../helpers/verification-token.helper';

export type RegisterDeps = {
  repository: {
    findByEmail: (email: string) => Promise<User | null>;
    create: (input: { email: string; passwordHash: string; name: string | null }) => Promise<User>;
    createVerificationToken: (input: {
      userId: string;
      tokenHash: string;
      purpose: 'EMAIL_VERIFY';
      payload: string | null;
      expiresAt: Date;
    }) => Promise<unknown>;
  };
  hashPassword: (plain: string) => Promise<string>;
  signToken: SignToken;
  resolveAvatarUrl: (key: string | null) => Promise<string | null>;
  sendMail: (message: MailMessage) => Promise<void>;
  frontendUrl: string;
  logMailFailure: (message: string, error: unknown) => void;
};

export async function registerUseCase(
  deps: RegisterDeps,
  input: RegisterDto,
): Promise<AuthResponse> {
  const email = input.email.toLowerCase();
  const existing = await deps.repository.findByEmail(email);
  if (existing) {
    throw new ConflictException('Email already registered');
  }

  const passwordHash = await deps.hashPassword(input.password);
  const user = await deps.repository.create({
    email,
    passwordHash,
    name: input.name?.trim() || null,
  });

  const rawToken = createRawToken();
  await deps.repository.createVerificationToken({
    userId: user.id,
    tokenHash: hashToken(rawToken),
    purpose: 'EMAIL_VERIFY',
    payload: null,
    expiresAt: verificationTokenExpiresAt(),
  });

  const link = `${deps.frontendUrl}/verify-email?token=${rawToken}`;
  const template = welcomeWithVerification(link);
  try {
    await deps.sendMail({
      to: email,
      subject: template.subject,
      html: template.html,
      text: template.text,
      debugPayload: link,
    });
  } catch (error) {
    deps.logMailFailure(`Failed to send welcome/verification email to ${email}`, error);
  }

  const accessToken = deps.signToken({ sub: user.id, email: user.email });
  const avatarUrl = await deps.resolveAvatarUrl(user.avatarKey);

  return { accessToken, user: toAuthUser(user, avatarUrl) };
}
