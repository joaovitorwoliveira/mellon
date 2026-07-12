import type { FileDto, FolderDto } from '@mellon/shared';

import { deriveAddedFileStates } from '../derive-added-file-states.helper';

const ISO = '2026-01-01T00:00:00.000Z';

function folderDto(id: string, name: string, parentId: string | null): FolderDto {
  return { id, name, parentId, sortOrder: 0, createdAt: ISO, updatedAt: ISO };
}

function fileDto(id: string, name: string, type: FileDto['type'], folderId: string): FileDto {
  return {
    id,
    name,
    type,
    folderId,
    sortOrder: 0,
    contentVersion: 1,
    createdAt: ISO,
    updatedAt: ISO,
  };
}

const binding = { id: 'binding-1', folderId: 'folder-root', repoPath: 'docs' };

describe('deriveAddedFileStates', () => {
  it('synthesizes an ADDED state for a new file directly under the bound root', () => {
    const result = deriveAddedFileStates({
      binding,
      subtreeFolders: [folderDto('folder-root', 'Docs', null)],
      subtreeFiles: [fileDto('file-1', 'new.md', 'MARKDOWN', 'folder-root')],
      persistedFileIds: new Set(),
    });

    expect(result).toEqual([
      {
        fileId: 'file-1',
        bindingId: 'binding-1',
        repoPath: 'docs/new.md',
        tipSha: '',
        divergence: 'added',
        writebackPr: null,
      },
    ]);
  });

  it('joins nested folder segments into the synthesized repo path', () => {
    const result = deriveAddedFileStates({
      binding,
      subtreeFolders: [
        folderDto('folder-root', 'Docs', null),
        folderDto('folder-guides', 'guides', 'folder-root'),
      ],
      subtreeFiles: [fileDto('file-1', 'deep.md', 'MARKDOWN', 'folder-guides')],
      persistedFileIds: new Set(),
    });

    expect(result[0]?.repoPath).toBe('docs/guides/deep.md');
  });

  it('omits the repo path prefix segment when the binding is rooted at the repo root', () => {
    const result = deriveAddedFileStates({
      binding: { ...binding, repoPath: '' },
      subtreeFolders: [folderDto('folder-root', 'Docs', null)],
      subtreeFiles: [fileDto('file-1', 'new.md', 'MARKDOWN', 'folder-root')],
      persistedFileIds: new Set(),
    });

    expect(result[0]?.repoPath).toBe('new.md');
  });

  it('excludes files that already have a persisted synced file state', () => {
    const result = deriveAddedFileStates({
      binding,
      subtreeFolders: [folderDto('folder-root', 'Docs', null)],
      subtreeFiles: [fileDto('file-1', 'tracked.md', 'MARKDOWN', 'folder-root')],
      persistedFileIds: new Set(['file-1']),
    });

    expect(result).toEqual([]);
  });

  it('excludes non md/txt file types', () => {
    const result = deriveAddedFileStates({
      binding,
      subtreeFolders: [folderDto('folder-root', 'Docs', null)],
      subtreeFiles: [
        fileDto('file-canvas', 'Board', 'CANVAS', 'folder-root'),
        fileDto('file-note', 'Notes', 'NOTE', 'folder-root'),
      ],
      persistedFileIds: new Set(),
    });

    expect(result).toEqual([]);
  });

  it('includes txt files alongside markdown files', () => {
    const result = deriveAddedFileStates({
      binding,
      subtreeFolders: [folderDto('folder-root', 'Docs', null)],
      subtreeFiles: [fileDto('file-1', 'notes.txt', 'TEXT', 'folder-root')],
      persistedFileIds: new Set(),
    });

    expect(result[0]?.repoPath).toBe('docs/notes.txt');
  });
});
