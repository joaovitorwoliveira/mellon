import { describe, expect, it } from 'vitest';

import type { Locale } from '../../../common/locale.js';
import { passwordReset } from '../password-reset.js';

describe('passwordReset', () => {
  it('returns a non-empty branded template containing the link', () => {
    const template = passwordReset('https://app.example/reset');

    expect(template.subject).toContain('password');
    expect(template.html).toContain('Mellon');
    expect(template.html).toContain('https://app.example/reset');
    expect(template.text).toContain('https://app.example/reset');
  });

  it('defaults to English for an unknown locale', () => {
    const template = passwordReset('https://app.example/reset', 'fr' as Locale);

    expect(template.subject).toBe('Reset your Mellon password');
  });

  it('renders pt-BR copy', () => {
    const template = passwordReset('https://app.example/reset', 'pt-BR');

    expect(template.subject).toBe('Redefina sua senha do Mellon');
    expect(template.html).toContain('Redefinir senha');
    expect(template.text).toContain('https://app.example/reset');
  });
});
