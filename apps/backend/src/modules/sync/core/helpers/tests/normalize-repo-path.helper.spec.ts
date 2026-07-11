import { BadRequestException } from '@nestjs/common';

import { normalizeRepoPath } from '../normalize-repo-path.helper';

describe('normalizeRepoPath', () => {
  it('trims surrounding slashes', () => {
    expect(normalizeRepoPath('/docs/guides/')).toBe('docs/guides');
  });

  it('treats an empty string as the repo root', () => {
    expect(normalizeRepoPath('')).toBe('');
    expect(normalizeRepoPath('   ')).toBe('');
    expect(normalizeRepoPath('/')).toBe('');
  });

  it('collapses redundant slashes into clean segments', () => {
    expect(normalizeRepoPath('docs//guides')).toBe('docs/guides');
  });

  it('rejects a path containing a parent segment', () => {
    expect(() => normalizeRepoPath('docs/../secret')).toThrow(BadRequestException);
    expect(() => normalizeRepoPath('../secret')).toThrow(BadRequestException);
  });

  it('keeps dotted file-like segments that are not parent traversal', () => {
    expect(normalizeRepoPath('docs/v1.2')).toBe('docs/v1.2');
  });
});
