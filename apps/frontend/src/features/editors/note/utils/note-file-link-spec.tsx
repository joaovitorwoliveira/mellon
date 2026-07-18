import { createReactInlineContentSpec } from '@blocknote/react';

import { NOTE_FILE_LINK_TYPE } from '@mellon/shared';

import { NoteFileLinkInline } from '../components/NoteFileLinkInline';
import type { NoteEditor } from './note-blocknote-schema';

export const noteFileLinkSpec = createReactInlineContentSpec(
  {
    type: NOTE_FILE_LINK_TYPE,
    propSchema: {
      fileId: { default: '' },
      text: { default: '' },
    },
    content: 'none',
  } as const,
  {
    render: NoteFileLinkInline,
  },
);

export function insertNoteFileLink(editor: NoteEditor, fileId: string, text: string): void {
  editor.insertInlineContent([{ type: NOTE_FILE_LINK_TYPE, props: { fileId, text } }]);
}
