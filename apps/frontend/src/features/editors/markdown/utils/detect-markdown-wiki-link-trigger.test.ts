import { describe, expect, it } from 'vitest';

import { MELLON_FILE_LINK_SCHEME } from '@mellon/shared';

import { detectMarkdownWikiLinkTrigger } from './detect-markdown-wiki-link-trigger';

const FILE_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

function link(label: string, fileId: string): string {
  return `[${label}](${MELLON_FILE_LINK_SCHEME}${fileId})`;
}

describe('detectMarkdownWikiLinkTrigger', () => {
  it('returns an empty query when [[ is at the start of the document', () => {
    expect(detectMarkdownWikiLinkTrigger('[[', 2)).toEqual({ triggerStart: 0, query: '' });
  });

  it('returns the query when [[ is mid-line', () => {
    expect(detectMarkdownWikiLinkTrigger('hello [[wor', 11)).toEqual({
      triggerStart: 6,
      query: 'wor',
    });
  });

  it('returns the query after an existing mellon link', () => {
    const text = `See ${link('Doc', FILE_A)} and [[que`;
    const triggerStart = text.lastIndexOf('[[');
    expect(detectMarkdownWikiLinkTrigger(text, text.length)).toEqual({
      triggerStart,
      query: 'que',
    });
  });

  it('returns null for a lone [', () => {
    expect(detectMarkdownWikiLinkTrigger('[', 1)).toBeNull();
    expect(detectMarkdownWikiLinkTrigger('hello [wor', 9)).toBeNull();
  });

  it('returns null when the caret is before the closing bracket of [[', () => {
    expect(detectMarkdownWikiLinkTrigger('[[', 1)).toBeNull();
  });

  it('returns null when the caret is outside the trigger', () => {
    expect(detectMarkdownWikiLinkTrigger('[[foo]]', 7)).toBeNull();
    expect(detectMarkdownWikiLinkTrigger('[[foo]] bar', 10)).toBeNull();
  });

  it('returns null when the query contains a closing bracket', () => {
    expect(detectMarkdownWikiLinkTrigger('[[foo]', 6)).toBeNull();
  });

  it('returns null when the query spans a newline', () => {
    expect(detectMarkdownWikiLinkTrigger('[[foo\nbar', 9)).toBeNull();
  });
});
