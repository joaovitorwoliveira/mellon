import { DEFAULT_LOCALE, type Locale } from '../../common/locale.js';
import { ctaButton, paragraph, rawLink, renderEmail } from '../email-layout.js';
import type { EmailTemplate } from '../types.js';

type PasswordResetCopy = {
  subject: string;
  previewText: string;
  heading: string;
  prompt: string;
  ctaLabel: string;
  expiryNotice: string;
};

const PASSWORD_RESET_COPY: Record<Locale, PasswordResetCopy> = {
  en: {
    subject: 'Reset your Mellon password',
    previewText: 'Reset your Mellon password.',
    heading: 'Reset your password',
    prompt: 'Click the button below to reset your password:',
    ctaLabel: 'Reset password',
    expiryNotice:
      'This link expires in 1 hour. If you did not request this, you can ignore this email.',
  },
  'pt-BR': {
    subject: 'Redefina sua senha do Mellon',
    previewText: 'Redefina sua senha do Mellon.',
    heading: 'Redefina sua senha',
    prompt: 'Clique no botão abaixo para redefinir sua senha:',
    ctaLabel: 'Redefinir senha',
    expiryNotice:
      'Este link expira em 1 hora. Se você não solicitou isso, pode ignorar este e-mail.',
  },
};

export function passwordReset(link: string, locale: Locale = DEFAULT_LOCALE): EmailTemplate {
  const copy = PASSWORD_RESET_COPY[locale] ?? PASSWORD_RESET_COPY[DEFAULT_LOCALE];

  return {
    subject: copy.subject,
    html: renderEmail({
      previewText: copy.previewText,
      heading: copy.heading,
      locale,
      bodyBlocks: [
        paragraph(copy.prompt),
        ctaButton(copy.ctaLabel, link),
        rawLink(link),
        paragraph(copy.expiryNotice),
      ],
    }),
    text: `${copy.prompt}\n\n${link}\n\n${copy.expiryNotice}`,
  };
}
