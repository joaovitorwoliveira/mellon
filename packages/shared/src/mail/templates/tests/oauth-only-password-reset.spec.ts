import { describe, expect, it } from 'vitest';

import type { Locale } from '../../../common/locale.js';
import { oauthOnlyPasswordReset } from '../oauth-only-password-reset.js';

describe('oauthOnlyPasswordReset', () => {
  it('returns a non-empty branded template mentioning GitHub', () => {
    const template = oauthOnlyPasswordReset();

    expect(template.subject).toContain('GitHub');
    expect(template.html).toContain('Mellon');
    expect(template.html).toContain('Continue with GitHub');
    expect(template.text).toContain('Continue with GitHub');
  });

  it('defaults to English for an unknown locale', () => {
    const template = oauthOnlyPasswordReset('fr' as Locale);

    expect(template.subject).toBe('Your Mellon account uses GitHub sign-in');
  });

  it('renders pt-BR copy', () => {
    const template = oauthOnlyPasswordReset('pt-BR');

    expect(template.subject).toBe('Sua conta do Mellon usa login com GitHub');
    expect(template.html).toContain('Continuar com GitHub');
    expect(template.text).toContain('Continuar com GitHub');
  });
});
