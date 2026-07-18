import { useMemo } from 'react';

import type { FileSearchResult } from '@mellon/shared';

import { useDebouncedValue } from '@/common/hooks/use-debounced-value';
import { useTranslation } from '@/common/i18n';
import {
  SEARCH_MIN_QUERY_LENGTH,
  useFileSearch,
  useTree,
} from '@/features/explorer/hooks/use-tree';
import type { FileNode } from '@/features/explorer/types/tree.types';
import { allFiles, indexById } from '@/features/explorer/utils/tree';

import {
  filterWikiLinkNameCandidates,
  mapWikiLinkSearchCandidates,
  type WikiLinkPickerGroup,
} from '../utils/wiki-link-candidates';

const SEARCH_DEBOUNCE_MS = 250;

export type WikiLinkPickerLabels = {
  groupFileNames: string;
  groupInDocuments: string;
};

type BuildWikiLinkCandidateGroupsInput = {
  query: string;
  debouncedQuery: string;
  files: { node: FileNode; parent: string }[];
  searchResults: FileSearchResult[] | undefined;
  treeIndex: Record<string, { name: string } | undefined>;
  rootLabel: string;
  labels: WikiLinkPickerLabels;
  isSearchFetching: boolean;
  isSearchError: boolean;
};

export function buildWikiLinkCandidateGroups({
  query,
  debouncedQuery,
  files,
  searchResults,
  treeIndex,
  rootLabel,
  labels,
  isSearchFetching,
  isSearchError,
}: BuildWikiLinkCandidateGroupsInput): WikiLinkPickerGroup[] {
  const nameCandidates = filterWikiLinkNameCandidates(files, query);
  const showDocumentMatches = debouncedQuery.trim().length >= SEARCH_MIN_QUERY_LENGTH;
  const documentCandidates = showDocumentMatches
    ? mapWikiLinkSearchCandidates(searchResults ?? [], treeIndex, rootLabel)
    : [];

  const groups: WikiLinkPickerGroup[] = [
    {
      name: labels.groupFileNames,
      items: nameCandidates,
    },
  ];

  if (showDocumentMatches) {
    groups.push({
      name: labels.groupInDocuments,
      items: documentCandidates,
      status: isSearchError
        ? 'error'
        : isSearchFetching && documentCandidates.length === 0
          ? 'loading'
          : undefined,
    });
  }

  return groups;
}

export function useWikiLinkCandidateGroups(
  query: string,
  labels: WikiLinkPickerLabels,
): WikiLinkPickerGroup[] {
  const { data: tree = [] } = useTree();
  const debouncedQuery = useDebouncedValue(query, SEARCH_DEBOUNCE_MS);
  const {
    data: searchResults,
    isFetching: isSearchFetching,
    isError: isSearchError,
  } = useFileSearch(debouncedQuery);

  const { t } = useTranslation();
  const rootLabel = t('explorer.tree.rootLabel');
  const treeIndex = useMemo(() => indexById(tree), [tree]);
  const files = useMemo(() => allFiles(tree, rootLabel), [rootLabel, tree]);

  return useMemo(
    () =>
      buildWikiLinkCandidateGroups({
        query,
        debouncedQuery,
        files,
        searchResults,
        treeIndex,
        rootLabel,
        labels,
        isSearchFetching,
        isSearchError,
      }),
    [
      debouncedQuery,
      files,
      isSearchError,
      isSearchFetching,
      labels,
      query,
      rootLabel,
      searchResults,
      treeIndex,
    ],
  );
}

export function useWikiLinkCandidateContext(labels: WikiLinkPickerLabels) {
  const { data: tree = [] } = useTree();
  const { t } = useTranslation();
  const rootLabel = t('explorer.tree.rootLabel');
  const treeIndex = useMemo(() => indexById(tree), [tree]);
  const files = useMemo(() => allFiles(tree, rootLabel), [rootLabel, tree]);

  return { files, treeIndex, rootLabel, labels };
}

export { SEARCH_DEBOUNCE_MS };
