import { useBlockNoteEditor, useEditorState } from '@blocknote/react';

import { noteBlockNoteSchema, type NoteBlock, type NoteEditor } from './note-blocknote-schema';

export function useNoteEditor(): NoteEditor {
  return useBlockNoteEditor<
    typeof noteBlockNoteSchema.blockSchema,
    typeof noteBlockNoteSchema.inlineContentSchema,
    typeof noteBlockNoteSchema.styleSchema
  >();
}

export function asNoteBlock(block: unknown): NoteBlock {
  return block as NoteBlock;
}

export function asNoteBlocks(blocks: unknown[]): NoteBlock[] {
  return blocks as NoteBlock[];
}

export function getNoteBlock(editor: NoteEditor, id: string): NoteBlock | undefined {
  const block = editor.getBlock(id);
  return block ? asNoteBlock(block) : undefined;
}

export function useNoteToolbarBlocks(editor: NoteEditor): NoteBlock[] {
  return useEditorState({
    editor,
    selector: ({ editor: currentEditor }) => {
      const blocks = currentEditor.getSelection()?.blocks ?? [
        currentEditor.getTextCursorPosition().block,
      ];
      return asNoteBlocks(blocks);
    },
  });
}
