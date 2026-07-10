import { describe, expect, it } from 'vitest';

import type { Locale } from '../../../common/locale.js';
import { emailChangeVerification } from '../email-change-verification.js';

describe('emailChangeVerification', () => {
  it('returns a non-empty branded template containing the link', () => {
    const template = emailChangeVerification('https://app.example/verify-email-change');

    expect(template.subject).toContain('email');
    expect(template.html).toContain('Mellon');
    expect(template.html).toContain('https://app.example/verify-email-change');
    expect(template.text).toContain('https://app.example/verify-email-change');
  });

  it('defaults to English for an unknown locale', () => {
    const template = emailChangeVerification(
      'https://app.example/verify-email-change',
      'fr' as Locale,
    );

    expect(template.subject).toBe('Confirm your new email address');
  });

  it('renders pt-BR copy', () => {
    const template = emailChangeVerification('https://app.example/verify-email-change', 'pt-BR');

    expect(template.subject).toBe('Confirme seu novo endereço de e-mail');
    expect(template.html).toContain('Confirmar e-mail');
    expect(template.text).toContain('https://app.example/verify-email-change');
  });
});
