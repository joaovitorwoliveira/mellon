import type { FeedbackType } from '@mellon/shared';

import type { MailTemplate } from './password-reset.template';

const TYPE_LABELS: Record<FeedbackType, string> = {
  feature: 'Feature request',
  improvement: 'Improvement',
  bug: 'Bug',
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

type ProductFeedbackInput = {
  type: FeedbackType;
  message: string;
  userEmail: string;
  userId: string;
  workspaceId?: string;
};

export function productFeedback(input: ProductFeedbackInput): MailTemplate {
  const typeLabel = TYPE_LABELS[input.type];
  const safeMessage = escapeHtml(input.message.trim());
  const workspaceLine = input.workspaceId
    ? `<p><strong>Workspace:</strong> ${escapeHtml(input.workspaceId)}</p>`
    : '';
  const workspaceText = input.workspaceId ? `\nWorkspace: ${input.workspaceId}` : '';

  return {
    subject: `[Mellon feedback] ${typeLabel} — ${input.userEmail}`,
    html: `<p><strong>Type:</strong> ${typeLabel}</p><p><strong>From:</strong> ${escapeHtml(input.userEmail)} (${escapeHtml(input.userId)})</p>${workspaceLine}<p><strong>Message:</strong></p><p style="white-space:pre-wrap">${safeMessage}</p>`,
    text: `Type: ${typeLabel}\nFrom: ${input.userEmail} (${input.userId})${workspaceText}\n\nMessage:\n${input.message.trim()}`,
  };
}

export { TYPE_LABELS };
