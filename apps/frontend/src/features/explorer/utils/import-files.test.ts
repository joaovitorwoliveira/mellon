import { describe, expect, it } from 'vitest';

import { importFileName } from './import-files';

describe('importFileName', () => {
  it('maps .txt imports to .md names', () => {
    expect(importFileName('notes.txt')).toBe('notes.md');
    expect(importFileName('README.TXT')).toBe('README.md');
  });

  it('keeps .md names unchanged', () => {
    expect(importFileName('notes.md')).toBe('notes.md');
  });
});
