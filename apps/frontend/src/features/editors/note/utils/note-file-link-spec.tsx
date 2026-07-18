import { createReactInlineContentSpec } from '@blocknote/react';

import { NoteFileLinkInline } from '../components/NoteFileLinkInline';
import type { NoteEditor } from './note-blocknote-schema';

export const noteFileLinkSpec = createReactInlineContentSpec(
  {
    type: 'fileLink',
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
  editor.insertInlineContent([{ type: 'fileLink', props: { fileId, text } }]);
}
