import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';

import { useDebouncedValue } from '@/common/hooks/use-debounced-value';
import { useTranslation } from '@/common/i18n';
import {
  SEARCH_MIN_QUERY_LENGTH,
  useFileSearch,
  useTree,
} from '@/features/explorer/hooks/use-tree';
import { allFiles, indexById } from '@/features/explorer/utils/tree';

import { MarkdownWikiLinkPicker } from '../components/MarkdownWikiLinkPicker';
import { detectMarkdownWikiLinkTrigger } from '../utils/detect-markdown-wiki-link-trigger';
import { insertMarkdownWikiLink } from '../utils/format-markdown-file-link';
import {
  filterWikiLinkNameCandidates,
  mapWikiLinkSearchCandidates,
  type WikiLinkCandidate,
} from '../utils/wiki-link-candidates';
import { useTextareaCaretPosition } from './use-textarea-caret-position';

const SEARCH_DEBOUNCE_MS = 250;

type UseMarkdownWikiLinkPickerOptions = {
  value: string;
  onChange: (value: string) => void;
  readOnly?: boolean;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  containerRef: React.RefObject<HTMLElement | null>;
};

export function useMarkdownWikiLinkPicker({
  value,
  onChange,
  readOnly,
  textareaRef,
  containerRef,
}: UseMarkdownWikiLinkPickerOptions) {
  const { t } = useTranslation();
  const { data: tree = [] } = useTree();
  const [caretOffset, setCaretOffset] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const dismissedTriggerStartRef = useRef<number | null>(null);

  const syncCaret = useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    setCaretOffset(textarea.selectionStart);
  }, [textareaRef]);

  useEffect(() => {
    syncCaret();
  }, [syncCaret, value]);

  const trigger = useMemo(
    () => detectMarkdownWikiLinkTrigger(value, caretOffset),
    [caretOffset, value],
  );

  useEffect(() => {
    if (!trigger) {
      dismissedTriggerStartRef.current = null;
      return;
    }
    if (dismissedTriggerStartRef.current !== trigger.triggerStart) {
      setActiveIndex(0);
    }
  }, [trigger]);

  const isOpen =
    !readOnly && trigger !== null && dismissedTriggerStartRef.current !== trigger.triggerStart;

  const debouncedQuery = useDebouncedValue(trigger?.query ?? '', SEARCH_DEBOUNCE_MS);
  const {
    data: searchResults,
    isFetching: isSearchFetching,
    isError: isSearchError,
  } = useFileSearch(debouncedQuery);

  const rootLabel = t('explorer.tree.rootLabel');
  const treeIndex = useMemo(() => indexById(tree), [tree]);
  const files = useMemo(() => allFiles(tree, rootLabel), [rootLabel, tree]);

  const nameCandidates = useMemo(
    () => filterWikiLinkNameCandidates(files, trigger?.query ?? ''),
    [files, trigger?.query],
  );

  const showDocumentMatches = debouncedQuery.trim().length >= SEARCH_MIN_QUERY_LENGTH;
  const documentCandidates = useMemo(
    () =>
      showDocumentMatches
        ? mapWikiLinkSearchCandidates(searchResults ?? [], treeIndex, rootLabel)
        : [],
    [rootLabel, searchResults, showDocumentMatches, treeIndex],
  );

  const groups = useMemo(() => {
    const next: {
      name: string;
      items: WikiLinkCandidate[];
      status?: 'loading' | 'error';
    }[] = [
      {
        name: t('editors.markdown.wikiLinkPicker.groupFileNames'),
        items: nameCandidates,
      },
    ];

    if (showDocumentMatches) {
      next.push({
        name: t('editors.markdown.wikiLinkPicker.groupInDocuments'),
        items: documentCandidates,
        status: isSearchError
          ? ('error' as const)
          : isSearchFetching && documentCandidates.length === 0
            ? ('loading' as const)
            : undefined,
      });
    }

    return next;
  }, [documentCandidates, isSearchError, isSearchFetching, nameCandidates, showDocumentMatches, t]);

  const flat = useMemo(() => groups.flatMap((group) => group.items), [groups]);
  const boundedActiveIndex = Math.min(activeIndex, Math.max(0, flat.length - 1));

  const position = useTextareaCaretPosition({
    textareaRef,
    containerRef,
    caretOffset,
    enabled: isOpen,
  });

  const insertCandidate = useCallback(
    (candidate: WikiLinkCandidate) => {
      if (!trigger) return;
      const next = insertMarkdownWikiLink(
        value,
        trigger.triggerStart,
        caretOffset,
        candidate.name,
        candidate.id,
      );
      onChange(next.text);
      dismissedTriggerStartRef.current = trigger.triggerStart;
      requestAnimationFrame(() => {
        const textarea = textareaRef.current;
        if (!textarea) return;
        textarea.focus();
        textarea.setSelectionRange(next.caret, next.caret);
        setCaretOffset(next.caret);
      });
    },
    [caretOffset, onChange, textareaRef, trigger, value],
  );

  const dismiss = useCallback(() => {
    if (trigger) dismissedTriggerStartRef.current = trigger.triggerStart;
  }, [trigger]);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLTextAreaElement>) => {
      if (!isOpen) return;

      if (event.key === 'ArrowDown') {
        event.preventDefault();
        event.stopPropagation();
        setActiveIndex((index) => Math.min(flat.length - 1, index + 1));
        return;
      }

      if (event.key === 'ArrowUp') {
        event.preventDefault();
        event.stopPropagation();
        setActiveIndex((index) => Math.max(0, index - 1));
        return;
      }

      if (event.key === 'Enter') {
        if (flat.length === 0) return;
        event.preventDefault();
        event.stopPropagation();
        const candidate = flat[boundedActiveIndex];
        if (candidate) insertCandidate(candidate);
        return;
      }

      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        dismiss();
      }
    },
    [boundedActiveIndex, dismiss, flat, insertCandidate, isOpen],
  );

  const overlay =
    isOpen && position ? (
      <MarkdownWikiLinkPicker
        groups={groups}
        activeIndex={boundedActiveIndex}
        position={position}
        emptyLabel={t('editors.markdown.wikiLinkPicker.noMatches')}
        loadingLabel={t('editors.markdown.wikiLinkPicker.searching')}
        errorLabel={t('editors.markdown.wikiLinkPicker.searchFailed')}
        onHover={setActiveIndex}
        onSelect={insertCandidate}
      />
    ) : null;

  return {
    overlay,
    handleKeyDown,
    syncCaret,
  };
}
