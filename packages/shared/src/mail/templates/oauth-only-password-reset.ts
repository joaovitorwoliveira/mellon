import { DEFAULT_LOCALE, type Locale } from '../../common/locale.js';
import { paragraph, renderEmail, strong } from '../email-layout.js';
import type { EmailTemplate } from '../types.js';

type OauthOnlyPasswordResetCopy = {
  subject: string;
  previewText: string;
  heading: string;
  githubCta: string;
  bodyBeforeCta: string;
  bodyAfterCta: string;
};

const OAUTH_ONLY_PASSWORD_RESET_COPY: Record<Locale, OauthOnlyPasswordResetCopy> = {
  en: {
    subject: 'Your Mellon account uses GitHub sign-in',
    previewText: 'Use Continue with GitHub to sign in instead.',
    heading: 'This account uses GitHub sign-in',
    githubCta: 'Continue with GitHub',
    bodyBeforeCta: 'Use',
    bodyAfterCta: 'on the login page instead of resetting a password.',
  },
  'pt-BR': {
    subject: 'Sua conta do Mellon usa login com GitHub',
    previewText: 'Use Continuar com GitHub para entrar.',
    heading: 'Esta conta usa login com GitHub',
    githubCta: 'Continuar com GitHub',
    bodyBeforeCta: 'Use',
    bodyAfterCta: 'na página de login em vez de redefinir uma senha.',
  },
};

export function oauthOnlyPasswordReset(locale: Locale = DEFAULT_LOCALE): EmailTemplate {
  const copy =
    OAUTH_ONLY_PASSWORD_RESET_COPY[locale] ?? OAUTH_ONLY_PASSWORD_RESET_COPY[DEFAULT_LOCALE];

  return {
    subject: copy.subject,
    html: renderEmail({
      previewText: copy.previewText,
      heading: copy.heading,
      locale,
      bodyBlocks: [
        paragraph(`${copy.bodyBeforeCta} ${strong(copy.githubCta)} ${copy.bodyAfterCta}`),
      ],
    }),
    text: `${copy.heading}. ${copy.bodyBeforeCta} ${copy.githubCta} ${copy.bodyAfterCta}`,
  };
}
