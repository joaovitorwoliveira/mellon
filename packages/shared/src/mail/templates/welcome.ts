import { DEFAULT_LOCALE, type Locale } from '../../common/locale.js';
import { ctaButton, paragraph, rawLink, renderEmail } from '../email-layout.js';
import type { EmailTemplate } from '../types.js';

type WelcomeWithVerificationCopy = {
  subject: string;
  previewText: string;
  heading: string;
  intro: string;
  confirmPrompt: string;
  ctaLabel: string;
  expiryNotice: string;
};

const WELCOME_WITH_VERIFICATION_COPY: Record<Locale, WelcomeWithVerificationCopy> = {
  en: {
    subject: 'Welcome to Mellon — confirm your email',
    previewText: 'Confirm your email to get started with Mellon.',
    heading: 'Welcome to Mellon',
    intro: 'Your workspace for notes, docs, and canvases.',
    confirmPrompt: 'Confirm your email address to get started:',
    ctaLabel: 'Confirm email',
    expiryNotice:
      'This link expires in 1 hour. If you did not create this account, you can ignore this email.',
  },
  'pt-BR': {
    subject: 'Bem-vindo ao Mellon — confirme seu e-mail',
    previewText: 'Confirme seu e-mail para começar a usar o Mellon.',
    heading: 'Bem-vindo ao Mellon',
    intro: 'Seu espaço de trabalho para notas, documentos e quadros.',
    confirmPrompt: 'Confirme seu endereço de e-mail para começar:',
    ctaLabel: 'Confirmar e-mail',
    expiryNotice:
      'Este link expira em 1 hora. Se você não criou esta conta, pode ignorar este e-mail.',
  },
};

type WelcomeCopy = {
  subject: string;
  previewText: string;
  heading: string;
  intro: string;
  resumePrompt: string;
  ctaLabel: string;
};

const WELCOME_COPY: Record<Locale, WelcomeCopy> = {
  en: {
    subject: 'Welcome to Mellon',
    previewText: 'Jump back into your Mellon workspace.',
    heading: 'Welcome to Mellon',
    intro: 'Your workspace for notes, docs, and canvases.',
    resumePrompt: 'Jump back in anytime:',
    ctaLabel: 'Open Mellon',
  },
  'pt-BR': {
    subject: 'Bem-vindo ao Mellon',
    previewText: 'Volte para seu espaço de trabalho no Mellon.',
    heading: 'Bem-vindo ao Mellon',
    intro: 'Seu espaço de trabalho para notas, documentos e quadros.',
    resumePrompt: 'Volte quando quiser:',
    ctaLabel: 'Abrir Mellon',
  },
};

export function welcomeWithVerification(
  link: string,
  locale: Locale = DEFAULT_LOCALE,
): EmailTemplate {
  const copy =
    WELCOME_WITH_VERIFICATION_COPY[locale] ?? WELCOME_WITH_VERIFICATION_COPY[DEFAULT_LOCALE];

  return {
    subject: copy.subject,
    html: renderEmail({
      previewText: copy.previewText,
      heading: copy.heading,
      locale,
      bodyBlocks: [
        paragraph(copy.intro),
        paragraph(copy.confirmPrompt),
        ctaButton(copy.ctaLabel, link),
        rawLink(link),
        paragraph(copy.expiryNotice),
      ],
    }),
    text: `${copy.heading}! ${copy.intro}\n\n${copy.confirmPrompt}\n\n${link}\n\n${copy.expiryNotice}`,
  };
}

export function welcome(appUrl: string, locale: Locale = DEFAULT_LOCALE): EmailTemplate {
  const copy = WELCOME_COPY[locale] ?? WELCOME_COPY[DEFAULT_LOCALE];

  return {
    subject: copy.subject,
    html: renderEmail({
      previewText: copy.previewText,
      heading: copy.heading,
      locale,
      bodyBlocks: [
        paragraph(copy.intro),
        paragraph(copy.resumePrompt),
        ctaButton(copy.ctaLabel, appUrl),
        rawLink(appUrl),
      ],
    }),
    text: `${copy.heading}! ${copy.intro}\n\n${copy.resumePrompt}\n\n${appUrl}`,
  };
}
