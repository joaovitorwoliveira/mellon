import type { JsonValue } from '@mellon/shared';

import { validateNoteImportEnvelope } from '@/features/editors/note/utils/note-content';
import type { TreeNode } from '@/features/explorer/types/tree.types';
import { indexById } from '@/features/explorer/utils/tree';

export const IMPORT_EXTENSIONS = ['.md', '.txt', '.excalidraw', '.note'] as const;

const MAX_NAME_LENGTH = 255;

export function importFileName(rawName: string): string | null {
  const lower = rawName.toLowerCase();
  let extension: (typeof IMPORT_EXTENSIONS)[number] | null = null;

  for (const ext of IMPORT_EXTENSIONS) {
    if (lower.endsWith(ext)) {
      extension = ext;
      break;
    }
  }

  if (!extension) return null;

  const stem = rawName.slice(0, rawName.length - extension.length);
  const targetExt =
    extension === '.excalidraw' ? '.canvas' : extension === '.txt' ? '.md' : extension;
  const maxStem = MAX_NAME_LENGTH - targetExt.length;
  const truncatedStem = stem.length > maxStem ? stem.slice(0, maxStem) : stem;
  return `${truncatedStem}${targetExt}`;
}

export function resolveCollision(name: string, siblings: Set<string>): string {
  const lower = name.toLowerCase();
  if (!siblings.has(lower)) return name;

  const dotIndex = name.lastIndexOf('.');
  const stem = dotIndex > 0 ? name.slice(0, dotIndex) : name;
  const ext = dotIndex > 0 ? name.slice(dotIndex) : '';

  let counter = 1;
  while (true) {
    const candidate = `${stem} (${counter})${ext}`;
    if (!siblings.has(candidate.toLowerCase())) return candidate;
    counter++;
  }
}

export type PendingAsset = {
  id: string;
  mimeType: string;
  dataURL: string;
};

export type ExcalidrawImport = {
  elements: JsonValue[];
  appState: JsonValue;
  pendingAssets: PendingAsset[];
};

export function parseNoteImport(raw: string): JsonValue {
  const parsed = JSON.parse(raw) as unknown;
  const envelope = validateNoteImportEnvelope(parsed);
  return {
    schemaVersion: envelope.schemaVersion,
    blocks: envelope.blocks,
    assets: envelope.assets,
  };
}

export function parseExcalidrawImport(raw: string): ExcalidrawImport {
  const parsed = JSON.parse(raw) as Record<string, unknown>;

  if (parsed.type !== 'excalidraw') {
    throw new Error('Not a valid Excalidraw file');
  }
  if (!Array.isArray(parsed.elements)) {
    throw new Error('Invalid Excalidraw elements');
  }

  const appState =
    parsed.appState && typeof parsed.appState === 'object' && !Array.isArray(parsed.appState)
      ? (parsed.appState as JsonValue)
      : {};

  const pendingAssets: PendingAsset[] = [];
  if (parsed.files && typeof parsed.files === 'object' && !Array.isArray(parsed.files)) {
    for (const [id, value] of Object.entries(parsed.files as Record<string, unknown>)) {
      if (!value || typeof value !== 'object' || Array.isArray(value)) continue;
      const record = value as Record<string, unknown>;
      if (typeof record.dataURL === 'string' && typeof record.mimeType === 'string') {
        pendingAssets.push({
          id: typeof record.id === 'string' ? record.id : id,
          mimeType: record.mimeType,
          dataURL: record.dataURL,
        });
      }
    }
  }

  return {
    elements: parsed.elements as JsonValue[],
    appState,
    pendingAssets,
  };
}

export function siblingFileNames(tree: TreeNode[], folderId: string | null): Set<string> {
  const names = new Set<string>();

  const collect = (nodes: TreeNode[]) => {
    for (const node of nodes) {
      if (node.type !== 'folder') {
        names.add(node.name.toLowerCase());
      }
    }
  };

  if (folderId === null) {
    collect(tree);
    return names;
  }

  const folder = indexById(tree)[folderId];
  if (folder?.type === 'folder') {
    collect(folder.children);
  }
  return names;
}

export function isImportableFile(file: File): boolean {
  return importFileName(file.name) !== null;
}

export type ImportDropEntry = {
  file: File;
  relativePath: string;
};

function readAllDirectoryEntries(reader: FileSystemDirectoryReader): Promise<FileSystemEntry[]> {
  return new Promise((resolve, reject) => {
    const entries: FileSystemEntry[] = [];
    const readBatch = () => {
      reader.readEntries((batch) => {
        if (batch.length === 0) {
          resolve(entries);
          return;
        }
        entries.push(...batch);
        readBatch();
      }, reject);
    };
    readBatch();
  });
}

function fileFromEntry(entry: FileSystemFileEntry): Promise<File> {
  return new Promise((resolve, reject) => {
    entry.file(resolve, reject);
  });
}

async function traverseEntry(entry: FileSystemEntry, prefix: string): Promise<ImportDropEntry[]> {
  if (entry.isFile) {
    const file = await fileFromEntry(entry as FileSystemFileEntry);
    if (!isImportableFile(file)) return [];
    const relativePath = prefix ? `${prefix}${file.name}` : file.name;
    return [{ file, relativePath }];
  }

  if (!entry.isDirectory) return [];

  const dir = entry as FileSystemDirectoryEntry;
  const children = await readAllDirectoryEntries(dir.createReader());
  const nestedPrefix = prefix ? `${prefix}${entry.name}/` : `${entry.name}/`;
  const nested = await Promise.all(children.map((child) => traverseEntry(child, nestedPrefix)));
  return nested.flat();
}

export async function collectImportableFilesFromDrop(
  dataTransfer: DataTransfer,
): Promise<ImportDropEntry[]> {
  const items = dataTransfer.items;
  if (items && items.length > 0) {
    const entries: FileSystemEntry[] = [];
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item?.kind !== 'file') continue;
      const entry = item.webkitGetAsEntry?.() ?? null;
      if (entry) entries.push(entry);
    }
    if (entries.length > 0) {
      const results = await Promise.all(entries.map((entry) => traverseEntry(entry, '')));
      return results.flat();
    }
  }

  return Array.from(dataTransfer.files)
    .filter(isImportableFile)
    .map((file) => ({ file, relativePath: file.name }));
}

export function findChildFolderId(
  tree: TreeNode[],
  parentId: string | null,
  name: string,
): string | null {
  const lower = name.toLowerCase();
  let nodes: TreeNode[] = tree;

  if (parentId !== null) {
    const parent = indexById(tree)[parentId];
    nodes = parent?.type === 'folder' ? parent.children : [];
  }

  for (const node of nodes) {
    if (node.type === 'folder' && node.name.toLowerCase() === lower) return node.id;
  }
  return null;
}

export function relativeDirname(relativePath: string): string {
  const slash = relativePath.lastIndexOf('/');
  return slash > 0 ? relativePath.slice(0, slash) : '';
}
