export type MailTemplate = {
  subject: string;
  html: string;
  text: string;
};

export function emailChangeVerification(link: string): MailTemplate {
  return {
    subject: 'Confirm your new email address',
    html: `<p>Click the link below to confirm your new email address for Mellon:</p><p><a href="${link}">${link}</a></p><p>This link expires in 1 hour.</p>`,
    text: `Confirm your new email address for Mellon:\n\n${link}\n\nThis link expires in 1 hour.`,
  };
}
