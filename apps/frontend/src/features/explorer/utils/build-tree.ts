import type { FileDto, FileType, FolderDto, Locale } from '@mellon/shared';
import { defaultFileNameForKind } from '@mellon/shared';

import { formatRelativeTime } from '@/common/i18n';
import type {
  FileKind,
  FileNode,
  FolderNode,
  TreeNode,
} from '@/features/explorer/types/tree.types';

export function fileTypeToKind(type: FileType): FileKind {
  switch (type) {
    case 'MARKDOWN':
      return 'md';
    case 'TEXT':
      return 'txt';
    case 'CANVAS':
      return 'canvas';
    case 'NOTE':
      return 'note';
  }
}

export function kindToFileType(kind: FileKind): FileType {
  switch (kind) {
    case 'md':
      return 'MARKDOWN';
    case 'txt':
      return 'TEXT';
    case 'canvas':
      return 'CANVAS';
    case 'note':
      return 'NOTE';
  }
}

export function defaultNameFor(kind: FileKind | 'folder'): string {
  if (kind === 'folder') return 'New folder';
  return defaultFileNameForKind(kind);
}

export function folderToNode(folder: FolderDto): FolderNode {
  return {
    id: folder.id,
    name: folder.name,
    type: 'folder',
    children: [],
  };
}

export function fileToNode(file: FileDto, locale: Locale): FileNode {
  const kind = fileTypeToKind(file.type);
  const edited = formatRelativeTime(file.updatedAt, locale);

  if (kind === 'md') {
    return {
      id: file.id,
      name: file.name,
      type: 'md',
      edited,
      words: 0,
    };
  }

  if (kind === 'txt') {
    return {
      id: file.id,
      name: file.name,
      type: 'txt',
      edited,
    };
  }

  if (kind === 'note') {
    return { id: file.id, name: file.name, type: 'note', edited };
  }

  return { id: file.id, name: file.name, type: 'canvas', edited };
}

type FolderBuilder = {
  node: TreeNode & { type: 'folder' };
  sortOrder: number;
};

type FileBuilder = {
  node: FileNode;
  sortOrder: number;
};

function sortSiblings(items: (FolderBuilder | FileBuilder)[]): TreeNode[] {
  return [...items].sort((a, b) => a.sortOrder - b.sortOrder).map((item) => item.node);
}

export function buildTree(folders: FolderDto[], files: FileDto[], locale: Locale): TreeNode[] {
  const folderById = new Map<string, FolderBuilder>();

  for (const folder of folders) {
    folderById.set(folder.id, {
      sortOrder: folder.sortOrder,
      node: folderToNode(folder),
    });
  }

  const root: (FolderBuilder | FileBuilder)[] = [];
  const childrenByFolder = new Map<string, (FolderBuilder | FileBuilder)[]>();

  const childBucket = (folderId: string) => {
    let bucket = childrenByFolder.get(folderId);
    if (!bucket) {
      bucket = [];
      childrenByFolder.set(folderId, bucket);
    }
    return bucket;
  };

  for (const folder of folders) {
    const entry = folderById.get(folder.id)!;
    if (folder.parentId) childBucket(folder.parentId).push(entry);
    else root.push(entry);
  }

  for (const file of files) {
    const entry: FileBuilder = { sortOrder: file.sortOrder, node: fileToNode(file, locale) };
    if (file.folderId) childBucket(file.folderId).push(entry);
    else root.push(entry);
  }

  for (const [folderId, children] of childrenByFolder) {
    const folder = folderById.get(folderId);
    if (folder) folder.node.children = sortSiblings(children);
  }

  return sortSiblings(root);
}
