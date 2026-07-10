import { describe, expect, it } from 'vitest';

import type { Locale } from '../../../common/locale.js';
import { welcome, welcomeWithVerification } from '../welcome.js';

describe('welcomeWithVerification', () => {
  it('returns a non-empty branded template containing the link', () => {
    const template = welcomeWithVerification('https://app.example/verify');

    expect(template.subject).toContain('Welcome');
    expect(template.html).toContain('Mellon');
    expect(template.html).toContain('https://app.example/verify');
    expect(template.text).toContain('https://app.example/verify');
  });

  it('defaults to English when no locale is given', () => {
    const template = welcomeWithVerification('https://app.example/verify');

    expect(template.subject).toBe('Welcome to Mellon — confirm your email');
  });

  it('defaults to English for an unknown locale', () => {
    const template = welcomeWithVerification('https://app.example/verify', 'fr' as Locale);

    expect(template.subject).toBe('Welcome to Mellon — confirm your email');
  });

  it('renders pt-BR copy', () => {
    const template = welcomeWithVerification('https://app.example/verify', 'pt-BR');

    expect(template.subject).toBe('Bem-vindo ao Mellon — confirme seu e-mail');
    expect(template.html).toContain('Confirme seu endereço de e-mail');
    expect(template.html).toContain('conta do Mellon');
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

  it('defaults to English for an unknown locale', () => {
    const template = welcome('https://app.example/workspace', 'fr' as Locale);

    expect(template.subject).toBe('Welcome to Mellon');
  });

  it('renders pt-BR copy', () => {
    const template = welcome('https://app.example/workspace', 'pt-BR');

    expect(template.subject).toBe('Bem-vindo ao Mellon');
    expect(template.html).toContain('Abrir Mellon');
    expect(template.text).toContain('https://app.example/workspace');
  });
});
