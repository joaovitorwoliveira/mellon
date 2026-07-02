import '@blocknote/core/fonts/inter.css';
import { BlockNoteView } from '@blocknote/mantine';
import '@blocknote/mantine/style.css';
import type { Block } from '@blocknote/core';
import { useCreateBlockNote } from '@blocknote/react';
import { SuggestionMenuController } from '@blocknote/react';
import { memo, useCallback, useEffect, useMemo, useRef } from 'react';

import type { JsonValue } from '@mellon/shared';

import { toast } from '@/common/store/toast.store';
import { useAppPrefs } from '@/features/prefs/store/app-prefs.store';

import '../styles/note-blocknote.css';
import { NOTE_IMAGE_MAX_BYTES, blocksForEditor } from '../utils/note-content';
import { filterNoteSlashMenuItems } from '../utils/note-slash-menu';

type NoteEditorProps = {
  fileId: string;
  content: JsonValue;
  contentKey: string;
  isDirty: boolean;
  editable: boolean;
  onBlocksChange: (blocks: JsonValue[]) => void;
  uploadImage: (assetId: string, file: File) => Promise<string>;
};

function NoteEditorInner({
  content,
  contentKey,
  isDirty,
  editable,
  onBlocksChange,
  uploadImage,
}: NoteEditorProps) {
  const theme = useAppPrefs((s) => s.theme);
  const initialBlocks = useRef(blocksForEditor(content));
  const onBlocksChangeRef = useRef(onBlocksChange);
  const uploadImageRef = useRef(uploadImage);
  onBlocksChangeRef.current = onBlocksChange;
  uploadImageRef.current = uploadImage;

  const uploadFile = useCallback(async (file: File) => {
    if (file.size > NOTE_IMAGE_MAX_BYTES) {
      toast.error('Image is too large. Maximum size is 10 MB.');
      throw new Error('Image too large');
    }
    const assetId = crypto.randomUUID();
    return uploadImageRef.current(assetId, file);
  }, []);

  const editor = useCreateBlockNote({
    initialContent:
      initialBlocks.current.length > 0
        ? (initialBlocks.current as Block[])
        : undefined,
    uploadFile,
  });

  const stableOnChange = useCallback(() => {
    onBlocksChangeRef.current(editor.document as unknown as JsonValue[]);
  }, [editor]);

  const contentKeyRef = useRef(contentKey);
  useEffect(() => {
    if (isDirty) return;
    if (contentKey === contentKeyRef.current) return;
    contentKeyRef.current = contentKey;

    const nextBlocks = blocksForEditor(content);
    if (nextBlocks.length === 0) {
      editor.replaceBlocks(editor.document, [{ type: 'paragraph' }]);
      return;
    }
    editor.replaceBlocks(editor.document, nextBlocks as Block[]);
  }, [content, contentKey, editor, isDirty]);

  const slashMenu = useMemo(
    () => (
      <SuggestionMenuController
        triggerCharacter="/"
        getItems={(query) => filterNoteSlashMenuItems(editor, query)}
      />
    ),
    [editor],
  );

  return (
    <div className="mellon-note-editor min-h-0 flex-1 overflow-y-auto">
      <BlockNoteView
        editor={editor}
        editable={editable}
        theme={theme}
        slashMenu={false}
        onChange={stableOnChange}
      >
        {slashMenu}
      </BlockNoteView>
    </div>
  );
}

export default memo(NoteEditorInner);
