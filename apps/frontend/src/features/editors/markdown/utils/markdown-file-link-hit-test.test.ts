import { describe, expect, it } from 'vitest';

import { MELLON_FILE_LINK_SCHEME } from '@mellon/shared';

import { hitTestMarkdownFileLink } from './markdown-file-link-hit-test';

const FILE_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const FILE_B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

function link(label: string, fileId: string): string {
  return `[${label}](${MELLON_FILE_LINK_SCHEME}${fileId})`;
}

describe('hitTestMarkdownFileLink', () => {
  const single = `Before ${link('Doc A', FILE_A)} after.`;
  const adjacent = `${link('First', FILE_A)}${link('Second', FILE_B)}`;
  const spaced = `${link('First', FILE_A)} x ${link('Second', FILE_B)}`;
  const singleLink = link('Doc A', FILE_A);
  const singleLinkStart = single.indexOf(singleLink);
  const singleTextStart = single.indexOf('Doc A');
  const singleTargetStart = single.indexOf(MELLON_FILE_LINK_SCHEME);
  const firstAdjacentLink = link('First', FILE_A);
  const adjacentBoundary = firstAdjacentLink.length + 2;

  it('returns the target id when the offset is inside the link text', () => {
    expect(hitTestMarkdownFileLink(single, singleTextStart + 2)).toBe(FILE_A);
  });

  it('returns the target id when the offset is inside the target url', () => {
    expect(hitTestMarkdownFileLink(single, singleTargetStart + 4)).toBe(FILE_A);
  });

  it('returns null when the offset is before the link', () => {
    expect(hitTestMarkdownFileLink(single, 0)).toBeNull();
  });

  it('returns null when the offset is after the link', () => {
    expect(hitTestMarkdownFileLink(single, singleLinkStart + singleLink.length + 2)).toBeNull();
  });

  it('returns null when the offset is between two adjacent links', () => {
    expect(hitTestMarkdownFileLink(spaced, adjacentBoundary)).toBeNull();
  });

  it('returns the matching id for the second adjacent link', () => {
    expect(hitTestMarkdownFileLink(adjacent, firstAdjacentLink.length - 1)).toBe(FILE_A);
    expect(hitTestMarkdownFileLink(adjacent, firstAdjacentLink.length + 3)).toBe(FILE_B);
  });

  it('returns null when the content has no links', () => {
    expect(hitTestMarkdownFileLink('Plain markdown without links.', 4)).toBeNull();
  });
});
