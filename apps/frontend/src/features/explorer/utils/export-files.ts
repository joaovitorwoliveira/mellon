import { strToU8, zip } from 'fflate';

import { rewriteFileLinks, type JsonValue } from '@mellon/shared';

import {
  canvasContentFromJson,
  extractHydratedCanvasFiles,
  hydrateCanvasFiles,
} from '@/features/editors/canvas/utils/canvas-content';
import { markdownFromContent } from '@/features/editors/markdown/utils/markdown-content';
import { noteEnvelopeJson } from '@/features/editors/note/utils/note-content';
import type { FileKind, TreeNode } from '@/features/explorer/types/tree.types';
import { buildExportLinkRewriteMap } from '@/features/explorer/utils/export-link-paths';
import { indexById } from '@/features/explorer/utils/tree';

import * as filesApi from '../api/files.api';

export function exportDownloadName(name: string): string {
  if (name.toLowerCase().endsWith('.canvas')) {
    return `${name.slice(0, -'.canvas'.length)}.excalidraw`;
  }
  return name;
}

export function textExportPayload(
  name: string,
  text: string,
): { blob: Blob; downloadName: string } {
  return {
    blob: new Blob([text], { type: 'text/markdown' }),
    downloadName: name,
  };
}

export function excalidrawJson(
  elements: JsonValue[],
  appState: JsonValue,
  files: Record<string, unknown>,
): string {
  return JSON.stringify({
    type: 'excalidraw',
    version: 2,
    source: 'mellon',
    elements,
    appState,
    files,
  });
}

export function triggerDownload(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function downloadUrlData(
  name: string,
  type: 'md' | 'note',
  content: JsonValue,
): string | null {
  if (type === 'note') {
    const mime = 'application/json';
    return `${mime}:${name}:data:${mime};charset=utf-8,${encodeURIComponent(noteEnvelopeJson(content))}`;
  }
  const text = markdownFromContent(content);
  const mime = 'text/markdown';
  return `${mime}:${name}:data:${mime};charset=utf-8,${encodeURIComponent(text)}`;
}

export type ZipEntry = {
  path: string;
  fileId: string;
  type: FileKind;
};

export function collectZipEntries(tree: TreeNode[], folderId: string | null): ZipEntry[] {
  const entries: ZipEntry[] = [];

  const walk = (nodes: TreeNode[], prefix: string) => {
    for (const node of nodes) {
      if (node.type === 'folder') {
        const folderPath = prefix ? `${prefix}/${node.name}` : node.name;
        walk(node.children, folderPath);
      } else {
        const fileName = exportDownloadName(node.name);
        const filePath = prefix ? `${prefix}/${fileName}` : fileName;
        entries.push({ path: filePath, fileId: node.id, type: node.type });
      }
    }
  };

  if (folderId === null) {
    walk(tree, '');
    return entries;
  }

  const folder = indexById(tree)[folderId];
  if (folder?.type === 'folder') {
    walk(folder.children, folder.name);
  }
  return entries;
}

async function mapWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let nextIndex = 0;

  const worker = async () => {
    while (nextIndex < items.length) {
      const index = nextIndex++;
      results[index] = await fn(items[index]!);
    }
  };

  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => worker()));
  return results;
}

async function zipEntryBytes(entry: ZipEntry, entries: ZipEntry[]): Promise<Uint8Array> {
  const file = await filesApi.getFile(entry.fileId);
  const shouldRewriteLinks = entries.length > 1 && (entry.type === 'md' || entry.type === 'note');
  const linkMap = shouldRewriteLinks ? buildExportLinkRewriteMap(entry.path, entries) : null;
  const rewriteOptions = { unmapped: 'plain-text' as const };

  if (entry.type === 'md') {
    const content =
      linkMap === null
        ? file.content
        : rewriteFileLinks('MARKDOWN', file.content, linkMap, rewriteOptions);
    return strToU8(markdownFromContent(content));
  }
  if (entry.type === 'note') {
    const content =
      linkMap === null
        ? file.content
        : rewriteFileLinks('NOTE', file.content, linkMap, rewriteOptions);
    return strToU8(noteEnvelopeJson(content));
  }

  const refs = extractHydratedCanvasFiles(file.content);
  const hydrated = await hydrateCanvasFiles(refs);
  const excalidrawFiles: Record<string, unknown> = {};
  for (const [id, data] of Object.entries(hydrated)) {
    excalidrawFiles[id] = {
      mimeType: data.mimeType,
      id: data.id,
      dataURL: data.dataURL,
      created: data.created,
    };
  }
  const { elements, appState } = canvasContentFromJson(file.content);
  return strToU8(excalidrawJson(elements, appState, excalidrawFiles));
}

export async function buildZipBlob(entries: ZipEntry[]): Promise<Blob> {
  const fileContents = await mapWithConcurrency(entries, 4, async (entry) => {
    const bytes = await zipEntryBytes(entry, entries);
    return [entry.path, bytes] as const;
  });

  const zipData: Record<string, Uint8Array> = Object.fromEntries(fileContents);

  const compressed = await new Promise<Uint8Array>((resolve, reject) => {
    zip(zipData, (err, result) => {
      if (err) reject(err);
      else resolve(result);
    });
  });

  return new Blob([compressed as BlobPart], { type: 'application/zip' });
}
