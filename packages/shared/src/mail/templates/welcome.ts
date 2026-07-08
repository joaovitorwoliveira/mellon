import { ctaButton, paragraph, rawLink, renderEmail } from '../email-layout.js';
import type { EmailTemplate } from '../types.js';

export function welcomeWithVerification(link: string): EmailTemplate {
  return {
    subject: 'Welcome to Mellon — confirm your email',
    html: renderEmail({
      previewText: 'Confirm your email to get started with Mellon.',
      heading: 'Welcome to Mellon',
      bodyBlocks: [
        paragraph('Your workspace for notes, docs, and canvases.'),
        paragraph('Confirm your email address to get started:'),
        ctaButton('Confirm email', link),
        rawLink(link),
        paragraph(
          'This link expires in 1 hour. If you did not create this account, you can ignore this email.',
        ),
      ],
    }),
    text: `Welcome to Mellon! Your workspace for notes, docs, and canvases.\n\nConfirm your email address to get started:\n\n${link}\n\nThis link expires in 1 hour. If you did not create this account, you can ignore this email.`,
  };
}

export function welcome(appUrl: string): EmailTemplate {
  return {
    subject: 'Welcome to Mellon',
    html: renderEmail({
      previewText: 'Jump back into your Mellon workspace.',
      heading: 'Welcome to Mellon',
      bodyBlocks: [
        paragraph('Your workspace for notes, docs, and canvases.'),
        paragraph('Jump back in anytime:'),
        ctaButton('Open Mellon', appUrl),
        rawLink(appUrl),
      ],
    }),
    text: `Welcome to Mellon! Your workspace for notes, docs, and canvases.\n\nJump back in anytime:\n\n${appUrl}`,
  };
}
