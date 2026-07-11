import type { User } from '@prisma/client';

import type { Locale } from '@mellon/shared';
import { welcomeWithVerification } from '@mellon/shared';

import type { MailMessage } from '../../../../../mail/types';
import {
  createRawToken,
  hashToken,
  verificationTokenExpiresAt,
} from '../../helpers/verification-token.helper';

export type ResendVerificationEmailDeps = {
  repository: {
    findById: (id: string) => Promise<User | null>;
    createVerificationToken: (input: {
      userId: string;
      tokenHash: string;
      purpose: 'EMAIL_VERIFY';
      payload: string | null;
      expiresAt: Date;
    }) => Promise<unknown>;
  };
  sendMail: (message: MailMessage) => Promise<void>;
  frontendUrl: string;
};

export async function resendVerificationEmailUseCase(
  deps: ResendVerificationEmailDeps,
  userId: string,
  locale: Locale,
): Promise<void> {
  const user = await deps.repository.findById(userId);
  if (!user || user.emailVerifiedAt) {
    return;
  }

  const rawToken = createRawToken();
  await deps.repository.createVerificationToken({
    userId: user.id,
    tokenHash: hashToken(rawToken),
    purpose: 'EMAIL_VERIFY',
    payload: null,
    expiresAt: verificationTokenExpiresAt(),
  });

  const link = `${deps.frontendUrl}/verify-email?token=${rawToken}`;
  const template = welcomeWithVerification(link, locale);
  await deps.sendMail({
    to: user.email,
    subject: template.subject,
    html: template.html,
    text: template.text,
    debugPayload: link,
  });
}
