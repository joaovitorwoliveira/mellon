import {
  BadRequestException,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import type { User } from '@prisma/client';
import {
  createRawToken,
  hashToken,
  verificationTokenExpiresAt,
} from '../../helpers/verification-token.helper';
import { emailChangeVerification } from '../../../../../mail/core/templates/email-change-verification.template';
import type { MailMessage } from '../../../../../mail/types';

export type RequestEmailChangeDeps = {
  repository: {
    findById: (id: string) => Promise<User | null>;
    findByEmail: (email: string) => Promise<User | null>;
    createVerificationToken: (input: {
      userId: string;
      tokenHash: string;
      purpose: 'EMAIL_CHANGE';
      payload: string;
      expiresAt: Date;
    }) => Promise<unknown>;
  };
  verifyPassword: (plain: string, hash: string) => Promise<boolean>;
  sendMail: (message: MailMessage) => Promise<void>;
  frontendUrl: string;
};

export type RequestEmailChangeInput = {
  userId: string;
  newEmail: string;
  currentPassword?: string;
};

export async function requestEmailChangeUseCase(
  deps: RequestEmailChangeDeps,
  input: RequestEmailChangeInput,
): Promise<void> {
  const user = await deps.repository.findById(input.userId);
  if (!user) {
    throw new UnauthorizedException('User no longer exists');
  }

  const newEmail = input.newEmail.toLowerCase();
  if (newEmail === user.email) {
    throw new BadRequestException(
      'New email must differ from the current email',
    );
  }

  const taken = await deps.repository.findByEmail(newEmail);
  if (taken) {
    throw new ConflictException('Email already in use');
  }

  if (user.passwordHash) {
    if (!input.currentPassword) {
      throw new BadRequestException('Current password is required');
    }
    const valid = await deps.verifyPassword(
      input.currentPassword,
      user.passwordHash,
    );
    if (!valid) {
      throw new UnauthorizedException('Current password is incorrect');
    }
  }

  const rawToken = createRawToken();
  await deps.repository.createVerificationToken({
    userId: user.id,
    tokenHash: hashToken(rawToken),
    purpose: 'EMAIL_CHANGE',
    payload: newEmail,
    expiresAt: verificationTokenExpiresAt(),
  });

  const link = `${deps.frontendUrl}/verify-email-change?token=${rawToken}`;
  const template = emailChangeVerification(link);
  await deps.sendMail({
    to: newEmail,
    subject: template.subject,
    html: template.html,
    text: template.text,
    debugPayload: link,
  });
}
