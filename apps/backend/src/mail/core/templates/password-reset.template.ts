export type MailTemplate = {
  subject: string;
  html: string;
  text: string;
};

export function passwordReset(link: string): MailTemplate {
  return {
    subject: 'Reset your Mellon password',
    html: `<p>Click the link below to reset your password:</p><p><a href="${link}">${link}</a></p><p>This link expires in 1 hour. If you did not request this, you can ignore this email.</p>`,
    text: `Reset your Mellon password:\n\n${link}\n\nThis link expires in 1 hour. If you did not request this, you can ignore this email.`,
  };
}
