import type { MailTemplate } from './password-reset.template';

export function welcomeWithVerification(link: string): MailTemplate {
  return {
    subject: 'Welcome to Mellon — confirm your email',
    html: `<p>Welcome to Mellon! Your workspace for notes, docs, and canvases.</p><p>Confirm your email address to get started:</p><p><a href="${link}">${link}</a></p><p>This link expires in 1 hour. If you did not create this account, you can ignore this email.</p>`,
    text: `Welcome to Mellon! Your workspace for notes, docs, and canvases.\n\nConfirm your email address to get started:\n\n${link}\n\nThis link expires in 1 hour. If you did not create this account, you can ignore this email.`,
  };
}

export function welcome(appUrl: string): MailTemplate {
  return {
    subject: 'Welcome to Mellon',
    html: `<p>Welcome to Mellon! Your workspace for notes, docs, and canvases.</p><p>Jump back in anytime:</p><p><a href="${appUrl}">${appUrl}</a></p>`,
    text: `Welcome to Mellon! Your workspace for notes, docs, and canvases.\n\nJump back in anytime:\n\n${appUrl}`,
  };
}
