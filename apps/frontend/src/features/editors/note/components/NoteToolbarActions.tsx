import type { BlockNoteEditor } from '@blocknote/core';
import {
  useBlockNoteEditor,
  useComponentsContext,
  useEditorState,
} from '@blocknote/react';

import { PaletteIcon, TrashIcon } from '@/common/components/icons';

import { NoteBlockColorPicker } from '../utils/note-block-color-picker';
import { useNoteBlocksColorState } from '../utils/note-block-colors';

function useToolbarBlocks(editor: BlockNoteEditor<any, any, any>) {
  return useEditorState({
    editor,
    selector: ({ editor }) =>
      editor.getSelection()?.blocks ?? [editor.getTextCursorPosition().block],
  });
}

export function NoteToolbarColorButton() {
  const Components = useComponentsContext()!;
  const editor = useBlockNoteEditor<any, any, any>();
  const blocks = useToolbarBlocks(editor);
  const colorState = useNoteBlocksColorState(editor, blocks);

  if (!colorState) {
    return null;
  }

  return (
    <Components.Generic.Menu.Root position="bottom">
      <Components.Generic.Menu.Trigger>
        <Components.FormattingToolbar.Button
          className="bn-button note-toolbar-color-trigger"
          data-test="colors"
          label="Colors"
          mainTooltip="Colors"
          icon={
            <span
              className="note-toolbar-color-preview"
              data-text-color={colorState.previewTextColor}
              data-background-color={colorState.previewBackgroundColor}
            >
              <PaletteIcon size={15} />
            </span>
          }
        />
      </Components.Generic.Menu.Trigger>
      <Components.Generic.Menu.Dropdown className="bn-menu-dropdown note-toolbar-color-dropdown">
        <NoteBlockColorPicker
          text={colorState.text}
          background={colorState.background}
        />
      </Components.Generic.Menu.Dropdown>
    </Components.Generic.Menu.Root>
  );
}

export function NoteToolbarDeleteButton() {
  const Components = useComponentsContext()!;
  const editor = useBlockNoteEditor<any, any, any>();
  const blocks = useToolbarBlocks(editor);

  return (
    <Components.FormattingToolbar.Button
      className="bn-button note-toolbar-delete"
      data-test="deleteBlock"
      label="Delete block"
      mainTooltip="Delete block"
      icon={<TrashIcon size={15} />}
      onClick={() => {
        editor.removeBlocks(blocks);
        window.setTimeout(() => editor.focus(), 0);
      }}
    />
  );
}
