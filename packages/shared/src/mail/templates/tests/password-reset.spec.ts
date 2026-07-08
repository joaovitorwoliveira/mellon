import { describe, expect, it } from 'vitest';

import { passwordReset } from '../password-reset.js';

describe('passwordReset', () => {
  it('returns a non-empty branded template containing the link', () => {
    const template = passwordReset('https://app.example/reset');

    expect(template.subject).toContain('password');
    expect(template.html).toContain('Mellon');
    expect(template.html).toContain('https://app.example/reset');
    expect(template.text).toContain('https://app.example/reset');
  });
});
