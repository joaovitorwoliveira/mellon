import { filterSuggestionItems, getDefaultSlashMenuItems } from '@blocknote/core/extensions';
import type { BlockNoteEditor } from '@blocknote/core';
import { getDefaultReactSlashMenuItems } from '@blocknote/react';

import { noteSlashMenuKeys } from './note-content';

const DISABLED_KEYS = noteSlashMenuKeys();

export async function filterNoteSlashMenuItems(editor: BlockNoteEditor, query: string) {
  const coreItems = getDefaultSlashMenuItems(editor).filter((item) => !DISABLED_KEYS.has(item.key));
  const filtered = filterSuggestionItems(coreItems, query);
  const reactByTitle = new Map(
    getDefaultReactSlashMenuItems(editor).map((item) => [item.title, item]),
  );
  return filtered.map((item) => reactByTitle.get(item.title)!);
}
