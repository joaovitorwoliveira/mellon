import { ctaButton, paragraph, rawLink, renderEmail } from '../email-layout.js';
import type { EmailTemplate } from '../types.js';

export function passwordReset(link: string): EmailTemplate {
  return {
    subject: 'Reset your Mellon password',
    html: renderEmail({
      previewText: 'Reset your Mellon password.',
      heading: 'Reset your password',
      bodyBlocks: [
        paragraph('Click the button below to reset your password:'),
        ctaButton('Reset password', link),
        rawLink(link),
        paragraph(
          'This link expires in 1 hour. If you did not request this, you can ignore this email.',
        ),
      ],
    }),
    text: `Reset your Mellon password:\n\n${link}\n\nThis link expires in 1 hour. If you did not request this, you can ignore this email.`,
  };
}
