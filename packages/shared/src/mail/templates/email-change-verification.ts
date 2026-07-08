import { ctaButton, paragraph, rawLink, renderEmail } from '../email-layout.js';
import type { EmailTemplate } from '../types.js';

export function emailChangeVerification(link: string): EmailTemplate {
  return {
    subject: 'Confirm your new email address',
    html: renderEmail({
      previewText: 'Confirm your new email address for Mellon.',
      heading: 'Confirm your new email address',
      bodyBlocks: [
        paragraph('Click the button below to confirm your new email address for Mellon:'),
        ctaButton('Confirm email', link),
        rawLink(link),
        paragraph('This link expires in 1 hour.'),
      ],
    }),
    text: `Confirm your new email address for Mellon:\n\n${link}\n\nThis link expires in 1 hour.`,
  };
}
