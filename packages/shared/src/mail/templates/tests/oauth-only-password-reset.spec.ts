import { describe, expect, it } from 'vitest';

import { oauthOnlyPasswordReset } from '../oauth-only-password-reset.js';

describe('oauthOnlyPasswordReset', () => {
  it('returns a non-empty branded template mentioning GitHub', () => {
    const template = oauthOnlyPasswordReset();

    expect(template.subject).toContain('GitHub');
    expect(template.html).toContain('Mellon');
    expect(template.html).toContain('Continue with GitHub');
    expect(template.text).toContain('Continue with GitHub');
  });
});
