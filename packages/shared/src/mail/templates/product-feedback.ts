import type { FeedbackType } from '../../feedback/types.js';
import { escapeHtml, paragraph, renderEmail, strong } from '../email-layout.js';
import type { EmailTemplate } from '../types.js';

const TYPE_LABELS: Record<FeedbackType, string> = {
  feature: 'Feature request',
  improvement: 'Improvement',
  bug: 'Bug',
};

type ProductFeedbackInput = {
  type: FeedbackType;
  message: string;
  userEmail: string;
  userId: string;
  workspaceId?: string;
};

export function productFeedback(input: ProductFeedbackInput): EmailTemplate {
  const typeLabel = TYPE_LABELS[input.type];
  const safeMessage = escapeHtml(input.message.trim());
  const workspaceBlock = input.workspaceId
    ? [paragraph(`${strong('Workspace:')} ${escapeHtml(input.workspaceId)}`)]
    : [];
  const workspaceText = input.workspaceId ? `\nWorkspace: ${input.workspaceId}` : '';

  return {
    subject: `[Mellon feedback] ${typeLabel} — ${input.userEmail}`,
    html: renderEmail({
      heading: 'New product feedback',
      bodyBlocks: [
        paragraph(`${strong('Type:')} ${typeLabel}`),
        paragraph(
          `${strong('From:')} ${escapeHtml(input.userEmail)} (${escapeHtml(input.userId)})`,
        ),
        ...workspaceBlock,
        paragraph(
          `${strong('Message:')}<br /><span style="white-space:pre-wrap;">${safeMessage}</span>`,
        ),
      ],
    }),
    text: `Type: ${typeLabel}\nFrom: ${input.userEmail} (${input.userId})${workspaceText}\n\nMessage:\n${input.message.trim()}`,
  };
}

export { TYPE_LABELS };
