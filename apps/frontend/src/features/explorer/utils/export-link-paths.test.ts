import { describe, expect, it } from 'vitest';

import { buildExportLinkRewriteMap, relativeZipPath } from './export-link-paths';

const FILE_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const FILE_B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const FILE_C = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

describe('relativeZipPath', () => {
  it('resolves targets in the same folder', () => {
    expect(relativeZipPath('docs/readme.md', 'docs/adr.md')).toBe('adr.md');
  });

  it('resolves targets nested deeper', () => {
    expect(relativeZipPath('readme.md', 'docs/sub/target.md')).toBe('docs/sub/target.md');
  });

  it('resolves targets nested shallower', () => {
    expect(relativeZipPath('docs/sub/source.md', 'readme.md')).toBe('../../readme.md');
  });

  it('resolves targets in a sibling branch', () => {
    expect(relativeZipPath('docs/a/source.md', 'docs/b/target.md')).toBe('../b/target.md');
  });
});

describe('buildExportLinkRewriteMap', () => {
  const entries = [
    { fileId: FILE_A, path: 'docs/readme.md' },
    { fileId: FILE_B, path: 'docs/sub/target.md' },
    { fileId: FILE_C, path: 'adr/ADR-004.md' },
  ];

  it('maps every bundled file id to a path relative to the source file', () => {
    expect(buildExportLinkRewriteMap('docs/readme.md', entries)).toEqual({
      [FILE_A]: 'readme.md',
      [FILE_B]: 'sub/target.md',
      [FILE_C]: '../adr/ADR-004.md',
    });
  });

  it('omits targets that are not in the entry list', () => {
    const map = buildExportLinkRewriteMap('docs/readme.md', entries);
    const outsideId = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';

    expect(map[outsideId]).toBeUndefined();
  });
});
