import { SideMenuExtension } from '@blocknote/core/extensions';
import { useComponentsContext, useExtensionState } from '@blocknote/react';

import { TrashIcon } from '@/common/components/icons';
import { useTranslation } from '@/common/i18n';

import { NoteBlockColorPicker } from '../utils/note-block-color-picker';
import { useNoteBlockColorState } from '../utils/note-block-colors';
import { asNoteBlock, useNoteEditor } from '../utils/note-editor';

export function NoteDragHandleMenu() {
  const { t } = useTranslation();
  const Components = useComponentsContext()!;
  const editor = useNoteEditor();
  const block = useExtensionState(SideMenuExtension, {
    selector: (state) => state?.block,
  });
  const colorState = useNoteBlockColorState(editor, block ? asNoteBlock(block) : undefined);

  if (!block) return null;

  return (
    <Components.Generic.Menu.Dropdown className="bn-menu-dropdown note-drag-handle-menu">
      {colorState ? (
        <NoteBlockColorPicker text={colorState.text} background={colorState.background} />
      ) : null}
      <Components.Generic.Menu.Item
        className="bn-menu-item note-drag-handle-delete"
        onClick={() => {
          const selectedBlocks = editor.getSelection()?.blocks;
          const blocksToRemove =
            selectedBlocks && selectedBlocks.some((item) => item.id === block.id)
              ? selectedBlocks
              : [block];
          editor.removeBlocks(blocksToRemove);
        }}
      >
        <span className="note-drag-handle-delete-content">
          <TrashIcon size={15} />
          {t('editors.note.deleteBlock')}
        </span>
      </Components.Generic.Menu.Item>
    </Components.Generic.Menu.Dropdown>
  );
}
