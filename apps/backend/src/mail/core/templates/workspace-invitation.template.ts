import type { WorkspaceRole } from '@mellon/shared';

import type { MailTemplate } from './password-reset.template';

const ROLE_DESCRIPTIONS: Record<WorkspaceRole, string> = {
  OWNER: 'owner',
  MEMBER: 'member',
  GUEST: 'guest (read-only)',
};

export function workspaceInvitation(input: {
  workspaceName: string;
  role: WorkspaceRole;
  link: string;
  recipientHasAccount: boolean;
}): MailTemplate {
  const roleDescription = ROLE_DESCRIPTIONS[input.role];
  const cta = input.recipientHasAccount
    ? 'Sign in to accept the invitation:'
    : 'Create your account to accept the invitation:';

  return {
    subject: `You've been invited to ${input.workspaceName} on Mellon`,
    html: `<p>You've been invited to join the workspace <strong>${escapeHtml(input.workspaceName)}</strong> on Mellon as ${roleDescription}.</p><p>${cta}</p><p><a href="${input.link}">${input.link}</a></p><p>If you don't recognize this workspace, you can ignore this email.</p>`,
    text: `You've been invited to join the workspace "${input.workspaceName}" on Mellon as ${roleDescription}.\n\n${cta}\n\n${input.link}\n\nIf you don't recognize this workspace, you can ignore this email.`,
  };
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
