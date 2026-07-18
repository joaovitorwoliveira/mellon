import { SuggestionMenu } from '@blocknote/core/extensions';
import { useExtensionState } from '@blocknote/react';
import { useCallback, useMemo, useRef } from 'react';

import { useDebouncedValue } from '@/common/hooks/use-debounced-value';
import { useTranslation } from '@/common/i18n';
import { FileTypeIcon } from '@/features/explorer/components/FileTypeIcon';
import { useFileSearch } from '@/features/explorer/hooks/use-tree';

import {
  buildWikiLinkCandidateGroups,
  SEARCH_DEBOUNCE_MS,
  useWikiLinkCandidateContext,
} from '../../shared/hooks/use-wiki-link-candidate-groups';
import type { WikiLinkPickerGroup } from '../../shared/utils/wiki-link-candidates';
import {
  NoteWikiLinkSuggestionMenu,
  type NoteWikiLinkSuggestionItem,
} from '../components/NoteWikiLinkSuggestionMenu';
import type { NoteEditor } from './note-blocknote-schema';
import { insertNoteFileLink } from './note-file-link-spec';
import { stripExtraWikiLinkBracket } from './note-wiki-link-prefix';
import { noteWikiLinkShouldOpen } from './note-wiki-link-should-open';

function snippetPlainText(
  segments: { text: string; highlighted: boolean }[] | undefined,
): string | undefined {
  if (!segments || segments.length === 0) return undefined;
  const text = segments.map((segment) => segment.text).join('');
  return text.length > 0 ? text : undefined;
}

function mapGroupsToSuggestionItems(
  groups: WikiLinkPickerGroup[],
  labels: { searching: string; searchFailed: string; noMatches: string },
): NoteWikiLinkSuggestionItem[] {
  const items: NoteWikiLinkSuggestionItem[] = [];

  for (const group of groups) {
    if (group.items.length === 0 && group.status) {
      items.push({
        title: group.status === 'loading' ? labels.searching : labels.searchFailed,
        group: group.name,
        statusOnly: true,
        onItemClick: () => {},
      });
      continue;
    }

    for (const candidate of group.items) {
      const excerpt = snippetPlainText(candidate.snippet);
      items.push({
        title: candidate.name,
        subtext: excerpt ? `${candidate.folder} — ${excerpt}` : candidate.folder,
        group: group.name,
        icon: <FileTypeIcon type={candidate.kind} />,
        fileId: candidate.id,
        fileName: candidate.name,
        onItemClick: () => {},
      });
    }
  }

  if (items.length === 0) {
    return [
      {
        title: labels.noMatches,
        statusOnly: true,
        onItemClick: () => {},
      },
    ];
  }

  return items;
}

export function useNoteWikiLinkMenu(editor: NoteEditor) {
  const { t } = useTranslation();
  const labels = useMemo(
    () => ({
      groupFileNames: t('editors.note.wikiLinkPicker.groupFileNames'),
      groupInDocuments: t('editors.note.wikiLinkPicker.groupInDocuments'),
    }),
    [t],
  );
  const pickerLabels = useMemo(
    () => ({
      searching: t('editors.note.wikiLinkPicker.searching'),
      searchFailed: t('editors.note.wikiLinkPicker.searchFailed'),
      noMatches: t('editors.note.wikiLinkPicker.noMatches'),
    }),
    [t],
  );

  const menuQuery = useExtensionState(SuggestionMenu, {
    selector: (state) => (state?.triggerCharacter === '[' ? state.query : ''),
  });
  const debouncedQuery = useDebouncedValue(menuQuery, SEARCH_DEBOUNCE_MS);
  const {
    data: searchResults,
    isFetching: isSearchFetching,
    isError: isSearchError,
  } = useFileSearch(debouncedQuery);
  const { files, treeIndex, rootLabel } = useWikiLinkCandidateContext(labels);

  const contextRef = useRef({
    files,
    treeIndex,
    rootLabel,
    labels,
    pickerLabels,
    debouncedQuery,
    searchResults,
    isSearchFetching,
    isSearchError,
  });
  contextRef.current = {
    files,
    treeIndex,
    rootLabel,
    labels,
    pickerLabels,
    debouncedQuery,
    searchResults,
    isSearchFetching,
    isSearchError,
  };

  const getItems = useCallback(async (query: string) => {
    const ctx = contextRef.current;
    const groups = buildWikiLinkCandidateGroups({
      query,
      debouncedQuery: ctx.debouncedQuery,
      files: ctx.files,
      searchResults: ctx.searchResults,
      treeIndex: ctx.treeIndex,
      rootLabel: ctx.rootLabel,
      labels: ctx.labels,
      isSearchFetching: ctx.isSearchFetching,
      isSearchError: ctx.isSearchError,
    });
    return mapGroupsToSuggestionItems(groups, ctx.pickerLabels);
  }, []);

  const onItemClick = useCallback(
    (item: NoteWikiLinkSuggestionItem) => {
      if (!item.fileId || !item.fileName || item.statusOnly) return;
      stripExtraWikiLinkBracket(editor);
      insertNoteFileLink(editor, item.fileId, item.fileName);
    },
    [editor],
  );

  return {
    getItems,
    onItemClick,
    shouldOpen: noteWikiLinkShouldOpen,
    suggestionMenuComponent: NoteWikiLinkSuggestionMenu,
  };
}
