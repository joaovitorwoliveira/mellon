import type { FeedbackType } from '@mellon/shared';

import { productFeedback } from '../../../../../mail/core/templates/product-feedback.template';
import type { MailMessage } from '../../../../../mail/types';

export type SubmitFeedbackDeps = {
  sendMail: (message: MailMessage) => Promise<void>;
  feedbackToEmail: string;
};

export type SubmitFeedbackInput = {
  type: FeedbackType;
  message: string;
  userEmail: string;
  userId: string;
  workspaceId?: string;
};

export async function submitFeedbackUseCase(
  deps: SubmitFeedbackDeps,
  input: SubmitFeedbackInput,
): Promise<void> {
  const template = productFeedback(input);
  await deps.sendMail({
    to: deps.feedbackToEmail,
    subject: template.subject,
    html: template.html,
    text: template.text,
  });
}
