import type { SyncedFileState } from '@prisma/client';

import { toSyncedFileStateDto } from '../to-synced-file-state-dto.helper';

const base: SyncedFileState = {
  id: 'state-1',
  bindingId: 'binding-1',
  fileId: 'file-1',
  repoPath: 'docs/readme.md',
  tipSha: 'sha-1',
  divergence: 'NONE',
  syncedContentVersion: 1,
  writebackPrId: null,
  writebackContentVersion: null,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

describe('toSyncedFileStateDto', () => {
  it('maps the row to the transport shape', () => {
    expect(toSyncedFileStateDto(base)).toEqual({
      fileId: 'file-1',
      bindingId: 'binding-1',
      repoPath: 'docs/readme.md',
      tipSha: 'sha-1',
      divergence: 'none',
      writebackPr: null,
    });
  });

  it('lowercases each divergence enum value', () => {
    expect(toSyncedFileStateDto({ ...base, divergence: 'EDITED' }).divergence).toBe('edited');
    expect(toSyncedFileStateDto({ ...base, divergence: 'ADDED' }).divergence).toBe('added');
    expect(toSyncedFileStateDto({ ...base, divergence: 'DELETED' }).divergence).toBe('deleted');
    expect(toSyncedFileStateDto({ ...base, divergence: 'BEHIND' }).divergence).toBe('behind');
  });

  it('threads the writeback pr ref through when provided', () => {
    const ref = { id: 'pr-1', number: 7, htmlUrl: 'https://github.com/acme/repo/pull/7' };

    expect(toSyncedFileStateDto(base, ref).writebackPr).toEqual(ref);
  });
});
