import { useComponentsContext } from '@blocknote/react';

import { PaletteIcon, TrashIcon } from '@/common/components/icons';
import { useTranslation } from '@/common/i18n';

import { NoteBlockColorPicker } from '../utils/note-block-color-picker';
import { useNoteBlocksColorState } from '../utils/note-block-colors';
import { useNoteEditor, useNoteToolbarBlocks } from '../utils/note-editor';

export function NoteToolbarColorButton() {
  const { t } = useTranslation();
  const Components = useComponentsContext()!;
  const editor = useNoteEditor();
  const blocks = useNoteToolbarBlocks(editor);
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
          label={t('editors.note.colors')}
          mainTooltip={t('editors.note.colors')}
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
        <NoteBlockColorPicker text={colorState.text} background={colorState.background} />
      </Components.Generic.Menu.Dropdown>
    </Components.Generic.Menu.Root>
  );
}

export function NoteToolbarDeleteButton() {
  const { t } = useTranslation();
  const Components = useComponentsContext()!;
  const editor = useNoteEditor();
  const blocks = useNoteToolbarBlocks(editor);

  return (
    <Components.FormattingToolbar.Button
      className="bn-button note-toolbar-delete"
      data-test="deleteBlock"
      label={t('editors.note.deleteBlock')}
      mainTooltip={t('editors.note.deleteBlock')}
      icon={<TrashIcon size={15} />}
      onClick={() => {
        editor.removeBlocks(blocks);
        window.setTimeout(() => editor.focus(), 0);
      }}
    />
  );
}
