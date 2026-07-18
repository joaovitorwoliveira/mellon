import { describe, expect, it } from 'vitest';

import { markdownUrlTransform } from './markdown-url-transform';

describe('markdownUrlTransform', () => {
  it('keeps mellon file links', () => {
    const href = 'mellon://file/8cd64413-32a7-43a4-a6f6-ef94a7e4de5d';
    expect(markdownUrlTransform(href)).toBe(href);
  });

  it('keeps ordinary https links', () => {
    expect(markdownUrlTransform('https://example.com/doc')).toBe('https://example.com/doc');
  });

  it('strips unsafe protocols', () => {
    expect(markdownUrlTransform('javascript:alert(1)')).toBe('');
  });
});
