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
  render: () => EmailTemplate;
};

export const EMAIL_PREVIEWS: EmailPreview[] = [
  {
    id: 'welcome-with-verification',
    name: 'Welcome — verify email (en)',
    description: 'Sent on registration and when a verification email is resent.',
    render: () => welcomeWithVerification(PREVIEW_LINK, 'en'),
  },
  {
    id: 'welcome-with-verification-pt-br',
    name: 'Welcome — verify email (pt-BR)',
    description: 'Sent on registration and when a verification email is resent.',
    render: () => welcomeWithVerification(PREVIEW_LINK, 'pt-BR'),
  },
  {
    id: 'welcome',
    name: 'Welcome — GitHub sign-in (en)',
    description: "Sent on a new user's first GitHub OAuth login.",
    render: () => welcome(PREVIEW_APP_URL, 'en'),
  },
  {
    id: 'welcome-pt-br',
    name: 'Welcome — GitHub sign-in (pt-BR)',
    description: "Sent on a new user's first GitHub OAuth login.",
    render: () => welcome(PREVIEW_APP_URL, 'pt-BR'),
  },
  {
    id: 'password-reset',
    name: 'Password reset (en)',
    description: 'Sent when a user requests a password reset link.',
    render: () => passwordReset(PREVIEW_RESET_LINK, 'en'),
  },
  {
    id: 'password-reset-pt-br',
    name: 'Password reset (pt-BR)',
    description: 'Sent when a user requests a password reset link.',
    render: () => passwordReset(PREVIEW_RESET_LINK, 'pt-BR'),
  },
  {
    id: 'oauth-only-password-reset',
    name: 'GitHub-only account (en)',
    description: 'Sent instead of a reset link when the account only has GitHub sign-in.',
    render: () => oauthOnlyPasswordReset('en'),
  },
  {
    id: 'oauth-only-password-reset-pt-br',
    name: 'GitHub-only account (pt-BR)',
    description: 'Sent instead of a reset link when the account only has GitHub sign-in.',
    render: () => oauthOnlyPasswordReset('pt-BR'),
  },
  {
    id: 'email-change-verification',
    name: 'Confirm new email (en)',
    description: 'Sent to the new address when a user changes their account email.',
    render: () => emailChangeVerification(PREVIEW_EMAIL_CHANGE_LINK, 'en'),
  },
  {
    id: 'email-change-verification-pt-br',
    name: 'Confirm new email (pt-BR)',
    description: 'Sent to the new address when a user changes their account email.',
    render: () => emailChangeVerification(PREVIEW_EMAIL_CHANGE_LINK, 'pt-BR'),
  },
  {
    id: 'workspace-invitation',
    name: 'Workspace invitation (en)',
    description: 'Sent when a member invites someone to a workspace.',
    render: () =>
      workspaceInvitation({
        workspaceName: 'Acme Docs',
        role: 'MEMBER',
        link: PREVIEW_INVITATION_LINK,
        recipientHasAccount: false,
        locale: 'en',
      }),
  },
  {
    id: 'workspace-invitation-pt-br',
    name: 'Workspace invitation (pt-BR)',
    description: 'Sent when a member invites someone to a workspace.',
    render: () =>
      workspaceInvitation({
        workspaceName: 'Acme Docs',
        role: 'MEMBER',
        link: PREVIEW_INVITATION_LINK,
        recipientHasAccount: false,
        locale: 'pt-BR',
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
