import { DEFAULT_LOCALE, type Locale } from '../../common/locale.js';
import { ctaButton, paragraph, rawLink, renderEmail } from '../email-layout.js';
import type { EmailTemplate } from '../types.js';

type EmailChangeVerificationCopy = {
  subject: string;
  previewText: string;
  heading: string;
  prompt: string;
  ctaLabel: string;
  expiryNotice: string;
};

const EMAIL_CHANGE_VERIFICATION_COPY: Record<Locale, EmailChangeVerificationCopy> = {
  en: {
    subject: 'Confirm your new email address',
    previewText: 'Confirm your new email address for Mellon.',
    heading: 'Confirm your new email address',
    prompt: 'Click the button below to confirm your new email address for Mellon:',
    ctaLabel: 'Confirm email',
    expiryNotice: 'This link expires in 1 hour.',
  },
  'pt-BR': {
    subject: 'Confirme seu novo endereço de e-mail',
    previewText: 'Confirme seu novo endereço de e-mail no Mellon.',
    heading: 'Confirme seu novo endereço de e-mail',
    prompt: 'Clique no botão abaixo para confirmar seu novo endereço de e-mail no Mellon:',
    ctaLabel: 'Confirmar e-mail',
    expiryNotice: 'Este link expira em 1 hora.',
  },
};

export function emailChangeVerification(
  link: string,
  locale: Locale = DEFAULT_LOCALE,
): EmailTemplate {
  const copy =
    EMAIL_CHANGE_VERIFICATION_COPY[locale] ?? EMAIL_CHANGE_VERIFICATION_COPY[DEFAULT_LOCALE];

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
