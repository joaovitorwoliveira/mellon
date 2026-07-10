import { describe, expect, it } from 'vitest';

import type { FileDto, FolderDto } from '@mellon/shared';

import type { TreeNode } from '@/features/explorer/types/tree.types';

import { insertFileNode, insertFolderNode, moveNode, removeNode, renameNode } from './tree-cache';

const ts = '2026-01-01T00:00:00.000Z';

function folder(id: string, name: string, parentId: string | null, sortOrder = 0): FolderDto {
  return { id, name, parentId, sortOrder, createdAt: ts, updatedAt: ts };
}

function file(
  id: string,
  name: string,
  folderId: string | null,
  sortOrder = 0,
  type: FileDto['type'] = 'MARKDOWN',
): FileDto {
  return {
    id,
    name,
    type,
    folderId,
    sortOrder,
    contentVersion: 1,
    createdAt: ts,
    updatedAt: ts,
  };
}

function folderNode(id: string, name: string, children: TreeNode[] = []): TreeNode {
  return { id, name, type: 'folder', children };
}

function fileNode(id: string, name: string): TreeNode {
  return { id, name, type: 'md', edited: 'just now', words: 0 };
}

describe('tree-cache', () => {
  it('inserts a folder at root', () => {
    const tree: TreeNode[] = [fileNode('f1', 'Alpha.md')];
    const result = insertFolderNode(tree, folder('d1', 'Docs', null));

    expect(result).toHaveLength(2);
    expect(result.map((n) => n.id)).toEqual(['f1', 'd1']);
    expect(result.find((n) => n.id === 'd1')).toEqual(folderNode('d1', 'Docs'));
  });

  it('inserts a file into a nested folder', () => {
    const tree: TreeNode[] = [folderNode('d1', 'Docs', [fileNode('f1', 'Alpha.md')])];
    const result = insertFileNode(tree, file('f2', 'Beta.md', 'd1'), 'en');

    const docs = result[0];
    expect(docs.type).toBe('folder');
    if (docs.type === 'folder') {
      expect(docs.children).toHaveLength(2);
      expect(docs.children.map((n) => n.id)).toEqual(['f1', 'f2']);
    }
  });

  it('renames a node by id', () => {
    const tree: TreeNode[] = [
      folderNode('d1', 'Docs', [fileNode('f1', 'Alpha.md')]),
      fileNode('f2', 'Beta.md'),
    ];
    const result = renameNode(tree, 'f1', 'Renamed.md');

    const docs = result[0];
    expect(docs.type).toBe('folder');
    if (docs.type === 'folder') {
      expect(docs.children[0].name).toBe('Renamed.md');
    }
    expect(result[1].name).toBe('Beta.md');
  });

  it('removes a node by id', () => {
    const tree: TreeNode[] = [
      folderNode('d1', 'Docs', [fileNode('f1', 'Alpha.md')]),
      fileNode('f2', 'Beta.md'),
    ];
    const result = removeNode(tree, 'f1');

    const docs = result[0];
    expect(docs.type).toBe('folder');
    if (docs.type === 'folder') {
      expect(docs.children).toHaveLength(0);
    }
    expect(result).toHaveLength(2);
  });

  it('moves a node between folders', () => {
    const tree: TreeNode[] = [
      folderNode('d1', 'Docs', [fileNode('f1', 'Alpha.md')]),
      folderNode('d2', 'Archive', []),
    ];
    const result = moveNode(tree, 'f1', 'd2');

    const docs = result[0];
    const archive = result[1];
    expect(docs.type).toBe('folder');
    expect(archive.type).toBe('folder');
    if (docs.type === 'folder' && archive.type === 'folder') {
      expect(docs.children).toHaveLength(0);
      expect(archive.children).toHaveLength(1);
      expect(archive.children[0].id).toBe('f1');
    }
  });

  it('moves a node to root', () => {
    const tree: TreeNode[] = [folderNode('d1', 'Docs', [fileNode('f1', 'Alpha.md')])];
    const result = moveNode(tree, 'f1', null);

    expect(result).toHaveLength(2);
    const docs = result.find((n) => n.id === 'd1');
    expect(docs?.type).toBe('folder');
    if (docs?.type === 'folder') {
      expect(docs.children).toHaveLength(0);
    }
    expect(result.find((n) => n.id === 'f1')).toBeDefined();
  });
});
