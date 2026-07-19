import { estimateTokenCount } from '../estimate-tokens.helper';

describe('estimateTokenCount', () => {
  it('returns zero for empty text', () => {
    expect(estimateTokenCount('')).toBe(0);
  });

  it('estimates roughly one token per four characters', () => {
    expect(estimateTokenCount('a'.repeat(400))).toBe(100);
  });

  it('rounds up a partial token', () => {
    expect(estimateTokenCount('abcde')).toBe(2);
  });

  it('never returns zero for non-empty text', () => {
    expect(estimateTokenCount('a')).toBe(1);
  });
});
