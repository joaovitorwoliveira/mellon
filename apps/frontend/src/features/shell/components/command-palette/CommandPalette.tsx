import { useCallback, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

import { DEV_DOC_TEMPLATES, SEARCH_HIGHLIGHT_START, SEARCH_HIGHLIGHT_STOP } from '@mellon/shared';

import { PlusIcon, SearchIcon, SettingsIcon, SunIcon } from '@/common/components/icons';
import { Kbd } from '@/common/components/ui';
import { useDebouncedValue } from '@/common/hooks/use-debounced-value';
import { useFocusTrap } from '@/common/hooks/use-focus-trap';
import { useShortcut } from '@/common/hooks/use-shortcut';
import { useTranslation } from '@/common/i18n';
import { catalogs } from '@/common/i18n/catalog';
import { translate } from '@/common/i18n/t';
import { isSettingsPath } from '@/common/utils/settings-path';
import { SHORTCUTS } from '@/common/utils/shortcuts';
import { FileTypeIcon } from '@/features/explorer/components/FileTypeIcon';
import {
  SEARCH_MIN_QUERY_LENGTH,
  useCreateFromTemplate,
  useCreateTreeNode,
  useFileSearch,
  useTree,
} from '@/features/explorer/hooks/use-tree';
import { useNavigation } from '@/features/explorer/store/navigation.store';
import type { NodeKind } from '@/features/explorer/types/tree.types';
import { fileTypeToKind } from '@/features/explorer/utils/build-tree';
import {
  devDocTemplateDescriptionKey,
  devDocTemplateLabelKey,
} from '@/features/explorer/utils/dev-doc-template-i18n';
import { allFiles, indexById } from '@/features/explorer/utils/tree';
import { useAppPrefs } from '@/features/prefs/store/app-prefs.store';
import { useSettingsNavigation } from '@/features/shell/hooks/use-settings-navigation';
import { useOverlays } from '@/features/shell/store/overlays.store';
import {
  ACTION_COMMAND_SEARCH_ALIASES,
  buildCommandSearchTerms,
  CREATE_COMMAND_SEARCH_ALIASES,
  matchesCommandPaletteSearch,
  TEMPLATE_COMMAND_SEARCH_ALIASES,
} from '@/features/shell/utils/command-palette-search';

const SEARCH_DEBOUNCE_MS = 250;

type PaletteIcon = 'plus' | 'settings' | 'theme' | NodeKind;
type SnippetSegment = { text: string; highlighted: boolean };
type PaletteItem = {
  label: string;
  hint?: string;
  icon: PaletteIcon;
  run: () => void;
  snippet?: SnippetSegment[];
  searchTerms?: readonly string[];
};
type PaletteGroup = { name: string; items: PaletteItem[]; status?: 'loading' | 'error' };

function splitSnippet(snippet: string): SnippetSegment[] {
  return snippet.split(SEARCH_HIGHLIGHT_START).flatMap((chunk, i) => {
    if (i === 0) return chunk ? [{ text: chunk, highlighted: false }] : [];
    const [highlighted, ...rest] = chunk.split(SEARCH_HIGHLIGHT_STOP);
    const plain = rest.join(SEARCH_HIGHLIGHT_STOP);
    const segments: SnippetSegment[] = [];
    if (highlighted) segments.push({ text: highlighted, highlighted: true });
    if (plain) segments.push({ text: plain, highlighted: false });
    return segments;
  });
}

function ItemIcon({ icon }: { icon: PaletteIcon }) {
  if (icon === 'plus') return <PlusIcon size={15} />;
  if (icon === 'settings') return <SettingsIcon size={15} />;
  if (icon === 'theme') return <SunIcon size={15} />;
  return <FileTypeIcon type={icon} />;
}

function scrollItemIntoView(
  container: HTMLDivElement,
  item: HTMLDivElement,
  direction: 'up' | 'down',
) {
  const containerRect = container.getBoundingClientRect();
  const itemRect = item.getBoundingClientRect();

  if (direction === 'down' && itemRect.bottom > containerRect.bottom) {
    container.scrollTop += itemRect.bottom - containerRect.bottom;
  } else if (direction === 'up' && itemRect.top < containerRect.top) {
    container.scrollTop -= containerRect.top - itemRect.top;
  }
}

export function CommandPalette() {
  const { t } = useTranslation();
  const location = useLocation();
  const open = useOverlays((s) => s.paletteOpen);
  const query = useOverlays((s) => s.paletteQuery);
  const index = useOverlays((s) => s.paletteIndex);
  const { data: tree = [] } = useTree();
  const debouncedQuery = useDebouncedValue(query, SEARCH_DEBOUNCE_MS);
  const {
    data: searchResults,
    isFetching: isSearchFetching,
    isError: isSearchError,
  } = useFileSearch(debouncedQuery);
  const theme = useAppPrefs((s) => s.theme);
  const setQuery = useOverlays((s) => s.setPaletteQuery);
  const setIndex = useOverlays((s) => s.setPaletteIndex);
  const close = useOverlays((s) => s.closePalette);
  const select = useNavigation((s) => s.select);
  const createTreeNode = useCreateTreeNode();
  const createFromTemplate = useCreateFromTemplate();
  const { openSettings, closeSettings } = useSettingsNavigation();
  const toggleTheme = useAppPrefs((s) => s.toggleTheme);

  const finishWorkspaceAction = useCallback(
    (fileId?: string) => {
      if (fileId) select(fileId);
      if (isSettingsPath(location.pathname)) closeSettings();
      close();
    },
    [select, close, closeSettings, location.pathname],
  );

  const rootLabel = t('explorer.tree.rootLabel');

  const create: PaletteItem[] = (
    [
      ['newMarkdown', 'md'],
      ['newNote', 'note'],
      ['newText', 'txt'],
      ['newCanvas', 'canvas'],
      ['newFolder', 'folder'],
    ] as const
  ).map(([key, kind]) => ({
    label: t(`shell.commandPalette.${key}`),
    searchTerms: buildCommandSearchTerms(
      [`shell.commandPalette.${key}`],
      CREATE_COMMAND_SEARCH_ALIASES[key],
    ),
    icon: 'plus' as const,
    run: () => {
      void createTreeNode(kind).then(() => finishWorkspaceAction());
    },
  }));

  const templates: PaletteItem[] = DEV_DOC_TEMPLATES.map((template) => {
    const labelKey = devDocTemplateLabelKey(template.id);
    const descriptionKey = devDocTemplateDescriptionKey(template.id);
    return {
      label: t('shell.commandPalette.newTemplate', { name: t(labelKey) }),
      hint: t(descriptionKey),
      searchTerms: buildCommandSearchTerms(
        ['shell.commandPalette.newTemplate', labelKey, descriptionKey],
        [...TEMPLATE_COMMAND_SEARCH_ALIASES],
        {
          en: { name: translate(catalogs.en, 'en', labelKey) },
          'pt-BR': { name: translate(catalogs['pt-BR'], 'pt-BR', labelKey) },
        },
      ),
      icon: 'md' as const,
      run: () => {
        void createFromTemplate(template.id).then((file) => finishWorkspaceAction(file?.id));
      },
    };
  });

  const files: PaletteItem[] = allFiles(tree, rootLabel).map(({ node, parent }) => ({
    label: node.name,
    hint: parent,
    icon: node.type,
    run: () => finishWorkspaceAction(node.id),
  }));

  const actions: PaletteItem[] = [
    {
      label: t('shell.commandPalette.openSettings'),
      searchTerms: buildCommandSearchTerms(
        ['shell.commandPalette.openSettings'],
        ACTION_COMMAND_SEARCH_ALIASES.openSettings,
      ),
      icon: 'settings',
      run: () => {
        close();
        openSettings();
      },
    },
    {
      label:
        theme === 'dark'
          ? t('shell.commandPalette.switchToLight')
          : t('shell.commandPalette.switchToDark'),
      searchTerms: buildCommandSearchTerms(
        ['shell.commandPalette.switchToLight', 'shell.commandPalette.switchToDark'],
        ACTION_COMMAND_SEARCH_ALIASES.theme,
      ),
      icon: 'theme',
      run: toggleTheme,
    },
  ];

  const treeIndex = indexById(tree);
  const showDocumentMatches = debouncedQuery.trim().length >= SEARCH_MIN_QUERY_LENGTH;
  const documentMatches: PaletteItem[] = (searchResults ?? []).map((result) => ({
    label: result.name,
    hint: (result.folderId ? treeIndex[result.folderId]?.name : undefined) ?? rootLabel,
    icon: fileTypeToKind(result.type),
    run: () => finishWorkspaceAction(result.fileId),
    snippet: splitSnippet(result.snippet),
  }));

  const q = query.trim().toLowerCase();
  let groups: PaletteGroup[];
  if (q) {
    const matchFile = (label: string) => label.toLowerCase().includes(q);
    const matchCommand = (item: PaletteItem) =>
      matchesCommandPaletteSearch(query, item.label, item.searchTerms ?? []);
    const candidateGroups: PaletteGroup[] = [
      { name: t('shell.commandPalette.groupGoTo'), items: files.filter((i) => matchFile(i.label)) },
    ];
    if (showDocumentMatches) {
      candidateGroups.push({
        name: t('shell.commandPalette.groupInDocuments'),
        items: documentMatches,
        status: isSearchError
          ? 'error'
          : isSearchFetching && documentMatches.length === 0
            ? 'loading'
            : undefined,
      });
    }
    candidateGroups.push(
      { name: t('shell.commandPalette.groupCreate'), items: create.filter(matchCommand) },
      {
        name: t('shell.commandPalette.groupTemplates'),
        items: templates.filter(matchCommand),
      },
      {
        name: t('shell.commandPalette.groupActions'),
        items: actions.filter(matchCommand),
      },
    );
    groups = candidateGroups.filter((g) => g.items.length > 0 || g.status);
  } else {
    const recent: PaletteItem[] = allFiles(tree, rootLabel)
      .slice(0, 5)
      .map(({ node }) => ({
        label: node.name,
        hint: node.edited,
        icon: node.type,
        run: () => finishWorkspaceAction(node.id),
      }));
    groups = [
      { name: t('shell.commandPalette.groupRecent'), items: recent },
      { name: t('shell.commandPalette.groupCreate'), items: create },
      { name: t('shell.commandPalette.groupTemplates'), items: templates },
      { name: t('shell.commandPalette.groupActions'), items: actions },
    ];
  }

  const flat = groups.flatMap((g) => g.items);
  const activeIndex = Math.min(index, Math.max(0, flat.length - 1));

  const navRef = useRef({ flat, activeIndex });
  navRef.current = { flat, activeIndex };

  const listRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef(new Map<number, HTMLDivElement>());
  const prevIndexRef = useRef(0);

  useFocusTrap(panelRef, open);

  useEffect(() => {
    if (!open) {
      prevIndexRef.current = 0;
      return;
    }
    const container = listRef.current;
    const item = itemRefs.current.get(activeIndex);
    if (!container || !item) return;

    const direction = activeIndex >= prevIndexRef.current ? 'down' : 'up';
    scrollItemIntoView(container, item, direction);
    prevIndexRef.current = activeIndex;
  }, [open, activeIndex]);

  const moveSelection = useCallback(
    (e: KeyboardEvent) => {
      const { flat, activeIndex } = navRef.current;
      const delta = e.key === 'ArrowDown' ? 1 : -1;
      setIndex(Math.min(flat.length - 1, Math.max(0, activeIndex + delta)));
    },
    [setIndex],
  );

  const runSelection = useCallback(() => {
    const { flat, activeIndex } = navRef.current;
    flat[activeIndex]?.run();
  }, []);

  useShortcut(SHORTCUTS.paletteNavigate.binding, moveSelection, { enabled: open });
  useShortcut(SHORTCUTS.paletteRun.binding, runSelection, { enabled: open });

  if (!open) return null;

  let counter = 0;
  return (
    <div
      onClick={close}
      className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh] bg-[rgba(0,0,0,0.46)] backdrop-blur-[3px]"
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={t('shell.commandPalette.dialogLabel')}
        onClick={(e) => e.stopPropagation()}
        className="w-[664px] max-w-[92vw] overflow-hidden rounded-[13px] border border-border-default bg-bg-overlay shadow-[var(--shadow-md)]"
      >
        <div className="flex items-center gap-[11px] border-b border-border-subtle px-4 py-[14px]">
          <SearchIcon size={17} className="flex-none text-text-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
            placeholder={t('shell.commandPalette.searchPlaceholder')}
            className="min-w-0 flex-1 border-none bg-transparent text-[14.5px] text-text-primary outline-none placeholder:text-text-muted"
          />
        </div>

        <div ref={listRef} className="max-h-[336px] overflow-y-auto p-[6px]">
          {groups.map((group) => (
            <div key={group.name}>
              <div className="px-[10px] pb-[5px] pt-[9px] font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-text-muted">
                {group.name}
              </div>
              {group.items.length === 0 && group.status && (
                <div className="px-[11px] py-[9px] text-[12.5px] text-text-muted">
                  {group.status === 'loading'
                    ? t('shell.commandPalette.searching')
                    : t('shell.commandPalette.searchFailed')}
                </div>
              )}
              {group.items.map((item) => {
                const i = counter++;
                const active = i === activeIndex;
                return (
                  <div
                    key={i}
                    ref={(el) => {
                      if (el) itemRefs.current.set(i, el);
                      else itemRefs.current.delete(i);
                    }}
                    onClick={item.run}
                    onMouseEnter={() => setIndex(i)}
                    className={`flex cursor-pointer items-center gap-[11px] rounded-lg px-[11px] ${
                      item.snippet ? 'py-[7px]' : 'h-[38px]'
                    } ${active ? 'bg-bg-elevated' : ''}`}
                  >
                    <span
                      className={`flex h-4 w-4 flex-none items-center justify-center text-text-muted ${
                        item.snippet ? 'self-start pt-[2px]' : ''
                      }`}
                    >
                      <ItemIcon icon={item.icon} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-[11px]">
                        <span className="min-w-0 flex-1 truncate text-[13.5px] text-text-primary">
                          {item.label}
                        </span>
                        {item.hint && (
                          <span className="flex-none text-[11.5px] text-text-muted">
                            {item.hint}
                          </span>
                        )}
                      </div>
                      {item.snippet && (
                        <div className="mt-[2px] truncate text-[12px] text-text-muted">
                          {item.snippet.map((segment, segmentIndex) =>
                            segment.highlighted ? (
                              <mark
                                key={segmentIndex}
                                className="rounded-[2px] bg-transparent font-semibold text-text-primary"
                              >
                                {segment.text}
                              </mark>
                            ) : (
                              <span key={segmentIndex}>{segment.text}</span>
                            ),
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
          {flat.length === 0 && (
            <div className="p-7 text-center text-[13px] text-text-muted">
              {t('shell.commandPalette.noMatches')}
            </div>
          )}
        </div>

        <div className="flex items-center gap-4 border-t border-border-subtle px-[14px] py-[9px] text-[11px] text-text-muted">
          <span className="flex items-center gap-[6px]">
            <Kbd>↑↓</Kbd> {t('shell.commandPalette.navigate')}
          </span>
          <span className="flex items-center gap-[6px]">
            <Kbd>↵</Kbd> {t('shell.commandPalette.select')}
          </span>
          <span className="flex items-center gap-[6px]">
            <Kbd>esc</Kbd> {t('shell.commandPalette.closeHint')}
          </span>
        </div>
      </div>
    </div>
  );
}
