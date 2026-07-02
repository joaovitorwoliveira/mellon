export type FileKind = 'md' | 'txt' | 'canvas' | 'note';
export type NodeKind = 'folder' | FileKind;

type NodeBase = { id: string; name: string };

export type FolderNode = NodeBase & { type: 'folder'; children: TreeNode[] };
export type MarkdownFileNode = NodeBase & { type: 'md'; edited: string; words: number };
export type TextFileNode = NodeBase & { type: 'txt'; edited: string };
export type CanvasFileNode = NodeBase & { type: 'canvas'; edited: string };
export type NoteFileNode = NodeBase & { type: 'note'; edited: string };

export type FileNode = MarkdownFileNode | TextFileNode | CanvasFileNode | NoteFileNode;
export type TreeNode = FolderNode | FileNode;
