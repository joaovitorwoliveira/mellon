import { codeBlockOptions } from '@blocknote/code-block';
import {
  BlockNoteSchema,
  createCodeBlockSpec,
  type Block,
  type BlockNoteEditor,
} from '@blocknote/core';

export const noteBlockNoteSchema = BlockNoteSchema.create().extend({
  blockSpecs: {
    codeBlock: createCodeBlockSpec(codeBlockOptions),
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
