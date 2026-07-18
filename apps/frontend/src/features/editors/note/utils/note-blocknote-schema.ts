import { codeBlockOptions } from '@blocknote/code-block';
import {
  BlockNoteSchema,
  createCodeBlockSpec,
  type Block,
  type BlockNoteEditor,
} from '@blocknote/core';

import { noteFileLinkSpec } from './note-file-link-spec';

export const noteBlockNoteSchema = BlockNoteSchema.create().extend({
  blockSpecs: {
    codeBlock: createCodeBlockSpec(codeBlockOptions),
  },
  inlineContentSpecs: {
    fileLink: noteFileLinkSpec,
  },
});

export type NoteEditor = BlockNoteEditor<
  typeof noteBlockNoteSchema.blockSchema,
  typeof noteBlockNoteSchema.inlineContentSchema,
  typeof noteBlockNoteSchema.styleSchema
>;

export type NoteBlock = Block<
  typeof noteBlockNoteSchema.blockSchema,
  typeof noteBlockNoteSchema.inlineContentSchema,
  typeof noteBlockNoteSchema.styleSchema
>;
