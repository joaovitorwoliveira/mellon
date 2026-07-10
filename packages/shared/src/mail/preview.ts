import type { Locale } from '../common/locale.js';
import { emailChangeVerification } from './templates/email-change-verification.js';
import { oauthOnlyPasswordReset } from './templates/oauth-only-password-reset.js';
import { passwordReset } from './templates/password-reset.js';
import { productFeedback } from './templates/product-feedback.js';
import { welcome, welcomeWithVerification } from './templates/welcome.js';
import { workspaceInvitation } from './templates/workspace-invitation.js';
import type { EmailTemplate } from './types.js';

const PREVIEW_LINK = 'https://app.mellon.example/verify-email?token=preview';
const PREVIEW_APP_URL = 'https://app.mellon.example/workspace';
const PREVIEW_RESET_LINK = 'https://app.mellon.example/reset-password?token=preview';
const PREVIEW_EMAIL_CHANGE_LINK = 'https://app.mellon.example/verify-email-change?token=preview';
const PREVIEW_INVITATION_LINK = 'https://app.mellon.example/invitations/preview';

export type EmailPreview = {
  id: string;
  name: string;
  description: string;
  render: (locale: Locale) => EmailTemplate;
};

export const EMAIL_PREVIEWS: EmailPreview[] = [
  {
    id: 'welcome-with-verification',
    name: 'Welcome — verify email',
    description: 'Sent on registration and when a verification email is resent.',
    render: (locale) => welcomeWithVerification(PREVIEW_LINK, locale),
  },
  {
    id: 'welcome',
    name: 'Welcome — GitHub sign-in',
    description: "Sent on a new user's first GitHub OAuth login.",
    render: (locale) => welcome(PREVIEW_APP_URL, locale),
  },
  {
    id: 'password-reset',
    name: 'Password reset',
    description: 'Sent when a user requests a password reset link.',
    render: (locale) => passwordReset(PREVIEW_RESET_LINK, locale),
  },
  {
    id: 'oauth-only-password-reset',
    name: 'GitHub-only account',
    description: 'Sent instead of a reset link when the account only has GitHub sign-in.',
    render: (locale) => oauthOnlyPasswordReset(locale),
  },
  {
    id: 'email-change-verification',
    name: 'Confirm new email',
    description: 'Sent to the new address when a user changes their account email.',
    render: (locale) => emailChangeVerification(PREVIEW_EMAIL_CHANGE_LINK, locale),
  },
  {
    id: 'workspace-invitation',
    name: 'Workspace invitation',
    description: 'Sent when a member invites someone to a workspace.',
    render: (locale) =>
      workspaceInvitation({
        workspaceName: 'Acme Docs',
        role: 'MEMBER',
        link: PREVIEW_INVITATION_LINK,
        recipientHasAccount: false,
        locale,
      }),
  },
  {
    id: 'product-feedback',
    name: 'Product feedback (internal)',
    description:
      'Sent to the Mellon team when a user submits in-app feedback. English-only — the recipient is the Mellon team, not the end user.',
    render: () =>
      productFeedback({
        type: 'feature',
        message: 'It would be great to have a dark mode toggle in the toolbar.',
        userEmail: 'user@example.com',
        userId: 'usr_preview',
        workspaceId: 'wsp_preview',
      }),
  },
];
