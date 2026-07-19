import {
  extractLeadingMarkdownTitle,
  sanitizeGeneratedFileStem,
  uniqueGeneratedFileName,
} from '../build-generated-file-name.helper';

describe('sanitizeGeneratedFileStem', () => {
  it('strips reserved characters and collapses whitespace', () => {
    expect(sanitizeGeneratedFileStem('  Foo / Bar: baz?*  ', 'Fallback')).toBe('Foo Bar baz');
  });

  it('falls back when empty after cleanup', () => {
    expect(sanitizeGeneratedFileStem('***', 'Diagram')).toBe('Diagram');
  });
});

describe('extractLeadingMarkdownTitle', () => {
  it('reads the first ATX h1', () => {
    expect(extractLeadingMarkdownTitle('# Prayer journal\n\n## Problem\n')).toBe('Prayer journal');
  });

  it('returns null when there is no h1', () => {
    expect(extractLeadingMarkdownTitle('## Problem\n\nText')).toBeNull();
  });
});

describe('uniqueGeneratedFileName', () => {
  it('appends a counter when the stem already exists', () => {
    expect(uniqueGeneratedFileName('User flow', '.canvas', ['User flow.canvas'], 'Diagram')).toBe(
      'User flow 2.canvas',
    );
  });
});
