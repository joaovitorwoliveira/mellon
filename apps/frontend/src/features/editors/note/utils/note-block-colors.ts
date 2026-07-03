import { blockHasType, editorHasBlockWithType } from '@blocknote/core';
import { useEditorState } from '@blocknote/react';
import { useCallback } from 'react';

import type { NoteBlock, NoteEditor } from './note-blocknote-schema';
import { getNoteBlock } from './note-editor';

export type NoteColorSection = {
  color: string;
  setColor: (color: string) => void;
};

type BlockColorProps = {
  textColor?: string;
  backgroundColor?: string;
};

function readColorProps(block: NoteBlock): BlockColorProps {
  return block.props as BlockColorProps;
}

export function blockSupportsTextColor(editor: NoteEditor, block: NoteBlock) {
  return (
    blockHasType(block, editor, block.type, { textColor: 'string' }) &&
    editorHasBlockWithType(editor, block.type, { textColor: 'string' })
  );
}

export function blockSupportsBackgroundColor(editor: NoteEditor, block: NoteBlock) {
  return (
    blockHasType(block, editor, block.type, { backgroundColor: 'string' }) &&
    editorHasBlockWithType(editor, block.type, { backgroundColor: 'string' })
  );
}

export function updateBlocksBackground(editor: NoteEditor, blocks: NoteBlock[], color: string) {
  for (const target of blocks) {
    editor.updateBlock(target, { props: { backgroundColor: color } });
  }
  window.setTimeout(() => editor.focus(), 0);
}

export function updateBlocksTextColor(editor: NoteEditor, blocks: NoteBlock[], color: string) {
  for (const target of blocks) {
    editor.updateBlock(target, { props: { textColor: color } });
  }
  window.setTimeout(() => editor.focus(), 0);
}

function readBlockColorState(editor: NoteEditor, block: NoteBlock | undefined) {
  if (!block) return undefined;

  const hasText = blockSupportsTextColor(editor, block);
  const hasBackground = blockSupportsBackgroundColor(editor, block);

  if (!hasText && !hasBackground) {
    return undefined;
  }

  const props = readColorProps(block);

  return {
    hasText,
    hasBackground,
    textColor: String(props.textColor ?? 'default'),
    backgroundColor: String(props.backgroundColor ?? 'default'),
  };
}

export function useNoteBlockColorState(editor: NoteEditor, block: NoteBlock | undefined) {
  const blockId = block?.id;

  const state = useEditorState({
    editor,
    selector: ({ editor: currentEditor }) => {
      if (!blockId) return undefined;
      return readBlockColorState(
        currentEditor as NoteEditor,
        getNoteBlock(currentEditor as NoteEditor, blockId),
      );
    },
  });

  const setTextColor = useCallback(
    (color: string) => {
      if (!blockId) return;
      const current = getNoteBlock(editor, blockId);
      if (!current || !blockSupportsTextColor(editor, current)) return;
      editor.updateBlock(current, { props: { textColor: color } });
      window.setTimeout(() => editor.focus(), 0);
    },
    [blockId, editor],
  );

  const setBackgroundColor = useCallback(
    (color: string) => {
      if (!blockId) return;
      const current = getNoteBlock(editor, blockId);
      if (!current || !blockSupportsBackgroundColor(editor, current)) return;
      editor.updateBlock(current, { props: { backgroundColor: color } });
      window.setTimeout(() => editor.focus(), 0);
    },
    [blockId, editor],
  );

  if (!state) return undefined;

  return {
    text: state.hasText ? { color: state.textColor, setColor: setTextColor } : undefined,
    background: state.hasBackground
      ? { color: state.backgroundColor, setColor: setBackgroundColor }
      : undefined,
    previewTextColor: state.textColor,
    previewBackgroundColor: state.backgroundColor,
  };
}

export function useNoteBlocksColorState(editor: NoteEditor, blocks: NoteBlock[]) {
  const primaryBlock = blocks[0];
  const blockIds = blocks.map((item) => item.id).join(',');

  const state = useEditorState({
    editor,
    selector: ({ editor: currentEditor }) => {
      if (!primaryBlock) return undefined;
      return readBlockColorState(
        currentEditor as NoteEditor,
        getNoteBlock(currentEditor as NoteEditor, primaryBlock.id),
      );
    },
  });

  const setTextColor = useCallback(
    (color: string) => {
      const targets = blockIds
        .split(',')
        .map((id) => getNoteBlock(editor, id))
        .filter((item): item is NoteBlock => item !== undefined);
      updateBlocksTextColor(editor, targets, color);
    },
    [blockIds, editor],
  );

  const setBackgroundColor = useCallback(
    (color: string) => {
      const targets = blockIds
        .split(',')
        .map((id) => getNoteBlock(editor, id))
        .filter((item): item is NoteBlock => item !== undefined);
      updateBlocksBackground(editor, targets, color);
    },
    [blockIds, editor],
  );

  if (!state) return undefined;

  return {
    text: state.hasText ? { color: state.textColor, setColor: setTextColor } : undefined,
    background: state.hasBackground
      ? { color: state.backgroundColor, setColor: setBackgroundColor }
      : undefined,
    previewTextColor: state.textColor,
    previewBackgroundColor: state.backgroundColor,
  };
}
