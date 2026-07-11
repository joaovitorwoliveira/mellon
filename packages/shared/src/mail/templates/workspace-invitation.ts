import { DEFAULT_LOCALE, type Locale } from '../../common/locale.js';
import type { WorkspaceRole } from '../../common/types.js';
import { ctaButton, escapeHtml, paragraph, rawLink, renderEmail, strong } from '../email-layout.js';
import type { EmailTemplate } from '../types.js';

type WorkspaceInvitationCopy = {
  heading: string;
  invitedIntro: (workspaceNameHtml: string, roleDescription: string) => string;
  ctaPromptHasAccount: string;
  ctaPromptNoAccount: string;
  ctaLabelHasAccount: string;
  ctaLabelNoAccount: string;
  unrecognizedNotice: string;
  roleDescriptions: Record<WorkspaceRole, string>;
  subject: (workspaceName: string) => string;
  text: (input: {
    workspaceName: string;
    roleDescription: string;
    ctaPrompt: string;
    link: string;
  }) => string;
};

const WORKSPACE_INVITATION_COPY: Record<Locale, WorkspaceInvitationCopy> = {
  en: {
    heading: 'You have been invited',
    invitedIntro: (workspaceNameHtml, roleDescription) =>
      `You've been invited to join the workspace ${strong(workspaceNameHtml)} on Mellon as ${roleDescription}.`,
    ctaPromptHasAccount: 'Sign in to accept the invitation:',
    ctaPromptNoAccount: 'Create your account to accept the invitation:',
    ctaLabelHasAccount: 'Sign in',
    ctaLabelNoAccount: 'Create account',
    unrecognizedNotice: "If you don't recognize this workspace, you can ignore this email.",
    roleDescriptions: {
      OWNER: 'owner',
      MEMBER: 'member',
      GUEST: 'guest (read-only)',
    },
    subject: (workspaceName) => `You've been invited to ${workspaceName} on Mellon`,
    text: ({ workspaceName, roleDescription, ctaPrompt, link }) =>
      `You've been invited to join the workspace "${workspaceName}" on Mellon as ${roleDescription}.\n\n${ctaPrompt}\n\n${link}\n\nIf you don't recognize this workspace, you can ignore this email.`,
  },
  'pt-BR': {
    heading: 'Você foi convidado',
    invitedIntro: (workspaceNameHtml, roleDescription) =>
      `Você foi convidado para participar do workspace ${strong(workspaceNameHtml)} no Mellon como ${roleDescription}.`,
    ctaPromptHasAccount: 'Entre para aceitar o convite:',
    ctaPromptNoAccount: 'Crie sua conta para aceitar o convite:',
    ctaLabelHasAccount: 'Entrar',
    ctaLabelNoAccount: 'Criar conta',
    unrecognizedNotice: 'Se você não reconhece este workspace, pode ignorar este e-mail.',
    roleDescriptions: {
      OWNER: 'proprietário',
      MEMBER: 'membro',
      GUEST: 'convidado (somente leitura)',
    },
    subject: (workspaceName) => `Você foi convidado para ${workspaceName} no Mellon`,
    text: ({ workspaceName, roleDescription, ctaPrompt, link }) =>
      `Você foi convidado para participar do workspace "${workspaceName}" no Mellon como ${roleDescription}.\n\n${ctaPrompt}\n\n${link}\n\nSe você não reconhece este workspace, pode ignorar este e-mail.`,
  },
};

export function workspaceInvitation(input: {
  workspaceName: string;
  role: WorkspaceRole;
  link: string;
  recipientHasAccount: boolean;
  locale?: Locale;
}): EmailTemplate {
  const copy =
    WORKSPACE_INVITATION_COPY[input.locale ?? DEFAULT_LOCALE] ??
    WORKSPACE_INVITATION_COPY[DEFAULT_LOCALE];
  const roleDescription = copy.roleDescriptions[input.role];
  const ctaPrompt = input.recipientHasAccount ? copy.ctaPromptHasAccount : copy.ctaPromptNoAccount;
  const ctaLabel = input.recipientHasAccount ? copy.ctaLabelHasAccount : copy.ctaLabelNoAccount;
  const safeWorkspaceName = escapeHtml(input.workspaceName);
  const subject = copy.subject(input.workspaceName);

  return {
    subject,
    html: renderEmail({
      previewText: `${subject}.`,
      heading: copy.heading,
      locale: input.locale ?? DEFAULT_LOCALE,
      bodyBlocks: [
        paragraph(copy.invitedIntro(safeWorkspaceName, roleDescription)),
        paragraph(ctaPrompt),
        ctaButton(ctaLabel, input.link),
        rawLink(input.link),
        paragraph(copy.unrecognizedNotice),
      ],
    }),
    text: copy.text({
      workspaceName: input.workspaceName,
      roleDescription,
      ctaPrompt,
      link: input.link,
    }),
  };
}
