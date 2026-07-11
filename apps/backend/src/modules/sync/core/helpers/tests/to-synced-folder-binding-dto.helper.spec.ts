import type { SyncedFolderBinding } from '@prisma/client';

import { toSyncedFolderBindingDto } from '../to-synced-folder-binding-dto.helper';

const row: SyncedFolderBinding = {
  id: 'binding-1',
  repoConnectionId: 'connection-1',
  folderId: 'folder-1',
  repoPath: 'docs',
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-02T00:00:00.000Z'),
};

describe('toSyncedFolderBindingDto', () => {
  it('maps the row to the transport shape with ISO timestamps', () => {
    expect(toSyncedFolderBindingDto(row)).toEqual({
      id: 'binding-1',
      repoConnectionId: 'connection-1',
      folderId: 'folder-1',
      repoPath: 'docs',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
    });
  });
});
