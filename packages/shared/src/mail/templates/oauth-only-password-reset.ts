import { paragraph, renderEmail, strong } from '../email-layout.js';
import type { EmailTemplate } from '../types.js';

export function oauthOnlyPasswordReset(): EmailTemplate {
  return {
    subject: 'Your Mellon account uses GitHub sign-in',
    html: renderEmail({
      previewText: 'Use Continue with GitHub to sign in instead.',
      heading: 'This account uses GitHub sign-in',
      bodyBlocks: [
        paragraph(
          `Use ${strong('Continue with GitHub')} on the login page instead of resetting a password.`,
        ),
      ],
    }),
    text: 'This account uses GitHub sign-in. Use Continue with GitHub on the login page instead of resetting a password.',
  };
}
