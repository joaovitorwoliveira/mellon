export type MailTemplate = {
  subject: string;
  html: string;
  text: string;
};

export function oauthOnlyPasswordReset(): MailTemplate {
  return {
    subject: 'Your Mellon account uses GitHub sign-in',
    html: '<p>This account uses GitHub sign-in. Use <strong>Continue with GitHub</strong> on the login page instead of resetting a password.</p>',
    text: 'This account uses GitHub sign-in. Use Continue with GitHub on the login page instead of resetting a password.',
  };
}
