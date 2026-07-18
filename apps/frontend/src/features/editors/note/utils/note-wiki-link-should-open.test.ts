import { describe, expect, it } from 'vitest';

import { noteWikiLinkShouldOpen } from './note-wiki-link-should-open';

function mockTransaction(text: string, cursor: number) {
  return {
    selection: { from: cursor },
    doc: {
      textBetween: (from: number, to: number) => text.slice(from, to),
    },
  };
}

describe('noteWikiLinkShouldOpen', () => {
  it('opens when the previous character is [', () => {
    expect(noteWikiLinkShouldOpen(mockTransaction('[[', 2) as never)).toBe(true);
    expect(noteWikiLinkShouldOpen(mockTransaction('hello [[', 7) as never)).toBe(true);
  });

  it('does not open for a lone [', () => {
    expect(noteWikiLinkShouldOpen(mockTransaction('hello ', 6) as never)).toBe(false);
    expect(noteWikiLinkShouldOpen(mockTransaction('hello (', 7) as never)).toBe(false);
  });

  it('does not open at document start', () => {
    expect(noteWikiLinkShouldOpen(mockTransaction('', 0) as never)).toBe(false);
  });
});
