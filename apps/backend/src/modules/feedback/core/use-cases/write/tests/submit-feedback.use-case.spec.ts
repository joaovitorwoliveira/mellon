import type { MailMessage } from '../../../../../../mail/types';

import { submitFeedbackUseCase } from '../submit-feedback.use-case';

describe('submitFeedbackUseCase', () => {
  it('sends feedback mail to the configured address', async () => {
    const sendMail = jest.fn<Promise<void>, [MailMessage]>().mockResolvedValue(undefined);

    await submitFeedbackUseCase(
      { sendMail, feedbackToEmail: 'owner@example.com' },
      {
        type: 'bug',
        message: 'Canvas export fails on Safari.',
        userEmail: 'user@example.com',
        userId: 'user-1',
        workspaceId: 'ws-1',
      },
    );

    expect(sendMail).toHaveBeenCalledWith({
      to: 'owner@example.com',
      subject: '[Mellon feedback] Bug — user@example.com',
      html: expect.stringContaining('Canvas export fails on Safari.') as string,
      text: expect.stringContaining('Canvas export fails on Safari.') as string,
    });
  });
});
