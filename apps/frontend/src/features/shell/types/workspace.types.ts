/*
 * Visualization-only types for the workspace mock. These mirror the prototype's
 * shape, NOT the eventual backend DTOs (the API stores markdown as ProseMirror
 * JSON and uses a `MARKDOWN | TEXT | CANVAS` enum — see docs/data-model.md).
 * When the backend lands, swap the mock data + these types for the shared
 * contracts in `@mellon/shared`.
 */

export type FileKind = 'md' | 'txt' | 'canvas';
export type NodeKind = 'folder' | FileKind;

export type MarkdownBlock =
  | { k: 'h1'; t: string }
  | { k: 'h2'; t: string }
  | { k: 'p'; t: string }
  | { k: 'code'; t: string }
  | { k: 'ul'; items: string[] };

export type MarkdownContent = { type: 'md'; blocks: MarkdownBlock[] };

type NodeBase = { id: string; name: string };

export type FolderNode = NodeBase & { type: 'folder'; children: TreeNode[] };
export type MarkdownFileNode = NodeBase & {
  type: 'md';
  edited: string;
  words: number;
  content: MarkdownContent;
};
export type TextFileNode = NodeBase & { type: 'txt'; edited: string; content: string };
export type CanvasFileNode = NodeBase & { type: 'canvas'; edited: string };

export type FileNode = MarkdownFileNode | TextFileNode | CanvasFileNode;
export type TreeNode = FolderNode | FileNode;

export type Theme = 'dark' | 'light';
export type AccentKey =
  | 'indigo'
  | 'blue'
  | 'cyan'
  | 'teal'
  | 'green'
  | 'amber'
  | 'orange'
  | 'rose'
  | 'violet'
  | 'slate';

export type SettingsSection =
  | 'account'
  | 'appearance'
  | 'keyboard'
  | 'editor'
  | 'about'
  | 'members';
