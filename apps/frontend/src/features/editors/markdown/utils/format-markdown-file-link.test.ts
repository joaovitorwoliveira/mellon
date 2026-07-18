import { describe, expect, it } from 'vitest';

import { MELLON_FILE_LINK_SCHEME } from '@mellon/shared';

import { formatMarkdownFileLink, insertMarkdownWikiLink } from './format-markdown-file-link';

const FILE_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

describe('formatMarkdownFileLink', () => {
  it('builds a mellon markdown link', () => {
    expect(formatMarkdownFileLink('Roadmap', FILE_ID)).toBe(
      `[Roadmap](${MELLON_FILE_LINK_SCHEME}${FILE_ID})`,
    );
  });
});

describe('insertMarkdownWikiLink', () => {
  it('replaces the trigger and query with a complete link', () => {
    const source = 'See [[road';
    const result = insertMarkdownWikiLink(source, 4, source.length, 'Roadmap', FILE_ID);
    expect(result.text).toBe(`See [Roadmap](${MELLON_FILE_LINK_SCHEME}${FILE_ID})`);
    expect(result.caret).toBe(result.text.length);
  });
});
