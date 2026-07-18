import type { FileSearchResult } from '@mellon/shared';
import { SEARCH_HIGHLIGHT_START, SEARCH_HIGHLIGHT_STOP } from '@mellon/shared';

import type { FileKind, FileNode } from '@/features/explorer/types/tree.types';
import { fileTypeToKind } from '@/features/explorer/utils/build-tree';

export type WikiLinkCandidate = {
  id: string;
  name: string;
  kind: FileKind;
  folder: string;
  snippet?: SnippetSegment[];
};

export type SnippetSegment = { text: string; highlighted: boolean };

export type WikiLinkPickerGroup = {
  name: string;
  items: WikiLinkCandidate[];
  status?: 'loading' | 'error';
};

export function filterWikiLinkNameCandidates(
  files: { node: FileNode; parent: string }[],
  query: string,
): WikiLinkCandidate[] {
  const normalized = query.trim().toLowerCase();
  const matches = normalized
    ? files.filter(({ node }) => node.name.toLowerCase().includes(normalized))
    : files;

  return matches.map(({ node, parent }) => ({
    id: node.id,
    name: node.name,
    kind: node.type,
    folder: parent,
  }));
}

export function mapWikiLinkSearchCandidates(
  results: FileSearchResult[],
  treeIndex: Record<string, { name: string } | undefined>,
  rootLabel: string,
): WikiLinkCandidate[] {
  return results.map((result) => ({
    id: result.fileId,
    name: result.name,
    kind: fileTypeToKind(result.type),
    folder: (result.folderId ? treeIndex[result.folderId]?.name : undefined) ?? rootLabel,
    snippet: splitSnippet(result.snippet),
  }));
}

function splitSnippet(snippet: string): SnippetSegment[] {
  return snippet.split(SEARCH_HIGHLIGHT_START).flatMap((chunk, index) => {
    if (index === 0) return chunk ? [{ text: chunk, highlighted: false }] : [];
    const [highlighted, ...rest] = chunk.split(SEARCH_HIGHLIGHT_STOP);
    const plain = rest.join(SEARCH_HIGHLIGHT_STOP);
    const segments: SnippetSegment[] = [];
    if (highlighted) segments.push({ text: highlighted, highlighted: true });
    if (plain) segments.push({ text: plain, highlighted: false });
    return segments;
  });
}
