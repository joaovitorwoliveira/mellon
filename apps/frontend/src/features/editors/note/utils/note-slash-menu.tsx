import type { BlockNoteEditor } from '@blocknote/core';
import type { DefaultSuggestionItem } from '@blocknote/core/extensions';
import { filterSuggestionItems, getDefaultSlashMenuItems } from '@blocknote/core/extensions';
import { getDefaultReactSlashMenuItems } from '@blocknote/react';

import { noteSlashMenuKeys } from './note-content';
import { stripSlashCommandPrefix } from './note-slash-query';

const DISABLED_KEYS = noteSlashMenuKeys();

const SLASH_BADGES: Partial<Record<string, string>> = {
  heading: '/h1',
  heading_2: '/h2',
  heading_3: '/h3',
  heading_4: '/h4',
  heading_5: '/h5',
  heading_6: '/h6',
  toggle_heading: '/toggle',
  toggle_heading_2: '/to2',
  toggle_heading_3: '/to3',
  toggle_list: '/togglelist',
  check_list: '/todo',
  bullet_list: '/ul',
  numbered_list: '/ol',
  code_block: '/code',
  quote: '/quote',
  paragraph: '/p',
  table: '/table',
  image: '/img',
};

const EXTRA_ALIASES: Partial<Record<string, string[]>> = {
  heading: ['h1'],
  heading_2: ['h2'],
  heading_3: ['h3'],
  heading_4: ['h4'],
  heading_5: ['h5'],
  heading_6: ['h6'],
  toggle_heading: ['toggle', 'to', 'th1', 'toggle1', 'toggleheading'],
  toggle_heading_2: ['th2', 'toggle2', 'to2'],
  toggle_heading_3: ['th3', 'toggle3', 'to3'],
  toggle_list: ['togglelist', 'tgl'],
  check_list: ['todo', 'task', 'check', 'checkbox', 'checklist'],
  bullet_list: ['ul', 'bullet', 'bullets'],
  numbered_list: ['ol', 'numbered', 'num'],
  code_block: ['code', 'pre'],
  quote: ['blockquote', 'bq'],
  paragraph: ['p', 'text'],
  table: ['grid'],
  image: ['img', 'pic', 'photo'],
};

function slashBadge(key: string): string | undefined {
  return SLASH_BADGES[key];
}

function augmentSlashItem(item: DefaultSuggestionItem): DefaultSuggestionItem {
  const extra = EXTRA_ALIASES[item.key] ?? [];
  const badge = slashBadge(item.key);
  if (extra.length === 0 && !badge) return item;
  return {
    ...item,
    ...(badge ? { badge } : {}),
    ...(extra.length > 0 ? { aliases: [...(item.aliases ?? []), ...extra] } : {}),
  };
}

function wrapSlashAction(
  editor: BlockNoteEditor,
  item: DefaultSuggestionItem,
): DefaultSuggestionItem {
  const action = item.onItemClick;
  return {
    ...item,
    onItemClick: () => {
      stripSlashCommandPrefix(editor);
      action();
    },
  };
}

export async function filterNoteSlashMenuItems(editor: BlockNoteEditor, query: string) {
  const allCore = getDefaultSlashMenuItems(editor);
  const allReact = getDefaultReactSlashMenuItems(editor);
  const reactByKey = new Map(allCore.map((item, index) => [item.key, allReact[index]!]));

  const coreItems = allCore.filter((item) => !DISABLED_KEYS.has(item.key));

  const augmented = coreItems.map(augmentSlashItem).map((item) => wrapSlashAction(editor, item));
  const filtered = filterSuggestionItems(augmented, query);

  return filtered.map((item) => {
    const badge = slashBadge(item.key);
    const react = reactByKey.get(item.key);
    if (!react) return { ...item, onItemClick: item.onItemClick };
    return {
      ...react,
      onItemClick: item.onItemClick,
      ...(badge ? { badge } : {}),
    };
  });
}
