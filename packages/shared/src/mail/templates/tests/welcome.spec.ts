import { describe, expect, it } from 'vitest';

import { welcome, welcomeWithVerification } from '../welcome.js';

describe('welcomeWithVerification', () => {
  it('returns a non-empty branded template containing the link', () => {
    const template = welcomeWithVerification('https://app.example/verify');

    expect(template.subject).toContain('Welcome');
    expect(template.html).toContain('Mellon');
    expect(template.html).toContain('https://app.example/verify');
    expect(template.text).toContain('https://app.example/verify');
  });
});

describe('welcome', () => {
  it('returns a non-empty branded template containing the app url', () => {
    const template = welcome('https://app.example/workspace');

    expect(template.subject).toContain('Welcome');
    expect(template.html).toContain('Mellon');
    expect(template.html).toContain('https://app.example/workspace');
    expect(template.text).toContain('https://app.example/workspace');
  });
});
