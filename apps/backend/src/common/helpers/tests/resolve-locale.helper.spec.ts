import { resolveLocale } from '../resolve-locale.helper';

describe('resolveLocale', () => {
  it('returns the locale when it is supported', () => {
    expect(resolveLocale('pt-BR')).toBe('pt-BR');
    expect(resolveLocale('en')).toBe('en');
  });

  it('defaults to en when the header is absent', () => {
    expect(resolveLocale(undefined)).toBe('en');
  });

  it('defaults to en when the header is unsupported', () => {
    expect(resolveLocale('fr')).toBe('en');
    expect(resolveLocale('pt')).toBe('en');
  });
});
