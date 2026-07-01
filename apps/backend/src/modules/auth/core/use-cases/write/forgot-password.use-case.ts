import {
  createRawToken,
  hashToken,
  verificationTokenExpiresAt,
} from '../../helpers/verification-token.helper';
import { oauthOnlyPasswordReset } from '../../../../../mail/core/templates/oauth-only-password-reset.template';
import { passwordReset } from '../../../../../mail/core/templates/password-reset.template';
import type { MailMessage } from '../../../../../mail/types';

export type ForgotPasswordDeps = {
  repository: {
    findByEmail: (email: string) => Promise<{
      id: string;
      passwordHash: string | null;
    } | null>;
    createVerificationToken: (input: {
      userId: string;
      tokenHash: string;
      purpose: 'PASSWORD_RESET';
      payload: string | null;
      expiresAt: Date;
    }) => Promise<unknown>;
  };
  sendMail: (message: MailMessage) => Promise<void>;
  frontendUrl: string;
};

export type ForgotPasswordInput = { email: string };

export async function forgotPasswordUseCase(
  deps: ForgotPasswordDeps,
  input: ForgotPasswordInput,
): Promise<void> {
  const user = await deps.repository.findByEmail(input.email.toLowerCase());
  if (!user) {
    return;
  }

  if (!user.passwordHash) {
    const template = oauthOnlyPasswordReset();
    await deps.sendMail({
      to: input.email.toLowerCase(),
      subject: template.subject,
      html: template.html,
      text: template.text,
    });
    return;
  }

  const rawToken = createRawToken();
  await deps.repository.createVerificationToken({
    userId: user.id,
    tokenHash: hashToken(rawToken),
    purpose: 'PASSWORD_RESET',
    payload: null,
    expiresAt: verificationTokenExpiresAt(),
  });

  const link = `${deps.frontendUrl}/reset-password?token=${rawToken}`;
  const template = passwordReset(link);
  await deps.sendMail({
    to: input.email.toLowerCase(),
    subject: template.subject,
    html: template.html,
    text: template.text,
    debugPayload: link,
  });
}
