import type { WorkspaceRole } from '../../common/types.js';
import { ctaButton, escapeHtml, paragraph, rawLink, renderEmail, strong } from '../email-layout.js';
import type { EmailTemplate } from '../types.js';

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
}): EmailTemplate {
  const roleDescription = ROLE_DESCRIPTIONS[input.role];
  const cta = input.recipientHasAccount
    ? 'Sign in to accept the invitation:'
    : 'Create your account to accept the invitation:';
  const safeWorkspaceName = escapeHtml(input.workspaceName);

  return {
    subject: `You've been invited to ${input.workspaceName} on Mellon`,
    html: renderEmail({
      previewText: `You've been invited to ${input.workspaceName} on Mellon.`,
      heading: 'You have been invited',
      bodyBlocks: [
        paragraph(
          `You've been invited to join the workspace ${strong(safeWorkspaceName)} on Mellon as ${roleDescription}.`,
        ),
        paragraph(cta),
        ctaButton(input.recipientHasAccount ? 'Sign in' : 'Create account', input.link),
        rawLink(input.link),
        paragraph("If you don't recognize this workspace, you can ignore this email."),
      ],
    }),
    text: `You've been invited to join the workspace "${input.workspaceName}" on Mellon as ${roleDescription}.\n\n${cta}\n\n${input.link}\n\nIf you don't recognize this workspace, you can ignore this email.`,
  };
}
