import { describe, expect, it } from 'vitest';

import { emailChangeVerification } from '../email-change-verification.js';

describe('emailChangeVerification', () => {
  it('returns a non-empty branded template containing the link', () => {
    const template = emailChangeVerification('https://app.example/verify-email-change');

    expect(template.subject).toContain('email');
    expect(template.html).toContain('Mellon');
    expect(template.html).toContain('https://app.example/verify-email-change');
    expect(template.text).toContain('https://app.example/verify-email-change');
  });
});
