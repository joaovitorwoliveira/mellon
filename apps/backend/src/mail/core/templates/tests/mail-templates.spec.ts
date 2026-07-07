import { emailChangeVerification } from '../email-change-verification.template';
import { passwordReset } from '../password-reset.template';

describe('mail templates', () => {
  it('builds an email change verification message', () => {
    const template = emailChangeVerification('https://app.example/verify');

    expect(template.subject).toContain('email');
    expect(template.html).toContain('https://app.example/verify');
    expect(template.text).toContain('https://app.example/verify');
  });

  it('builds a password reset message', () => {
    const template = passwordReset('https://app.example/reset');

    expect(template.subject).toContain('password');
    expect(template.html).toContain('https://app.example/reset');
    expect(template.text).toContain('https://app.example/reset');
  });
});
