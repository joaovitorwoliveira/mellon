import { describe, expect, it } from 'vitest';

import type { TreeNode } from '@/features/explorer/types/tree.types';

import { resolveNoteFileLinkDisplay } from './resolve-note-file-link-display';

const FILE_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

const tree: TreeNode[] = [
  {
    id: 'folder-1',
    name: 'Docs',
    type: 'folder',
    children: [
      {
        id: FILE_A,
        name: 'Live Name',
        type: 'md',
        edited: 'today',
        words: 1,
      },
    ],
  },
];

describe('resolveNoteFileLinkDisplay', () => {
  it('returns the live file name when the target exists', () => {
    expect(resolveNoteFileLinkDisplay(FILE_A, 'Stored Name', tree)).toEqual({
      label: 'Live Name',
      broken: false,
    });
  });

  it('uses stored text and marks the link broken when the target is missing', () => {
    expect(
      resolveNoteFileLinkDisplay('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'Stored Name', tree),
    ).toEqual({
      label: 'Stored Name',
      broken: true,
    });
  });

  it('falls back to the file id when stored text is empty', () => {
    expect(resolveNoteFileLinkDisplay('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '', tree)).toEqual({
      label: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      broken: true,
    });
  });

  it('treats folder ids as broken links', () => {
    expect(resolveNoteFileLinkDisplay('folder-1', 'Folder', tree)).toEqual({
      label: 'Folder',
      broken: true,
    });
  });
});
