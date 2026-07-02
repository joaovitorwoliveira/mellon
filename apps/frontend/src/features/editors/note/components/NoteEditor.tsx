import '@blocknote/core/fonts/inter.css';
import { BlockNoteView } from '@blocknote/mantine';
import '@blocknote/mantine/style.css';
import type { Block } from '@blocknote/core';
import {
  FormattingToolbarController,
  SideMenuController,
  SuggestionMenuController,
  useCreateBlockNote,
} from '@blocknote/react';
import { memo, useCallback, useEffect, useMemo, useRef } from 'react';

import type { JsonValue } from '@mellon/shared';

import { toast } from '@/common/store/toast.store';

import '../styles/note-blocknote.css';
import { NoteFormattingToolbar } from './NoteFormattingToolbar';
import { NoteSideMenu } from './NoteSideMenu';
import { noteBlockDeleteExtension } from '../utils/note-block-delete-extension';
import { noteBlockNoteSchema } from '../utils/note-blocknote-schema';
import { noteCodeBlockBoundaryExtension } from '../utils/note-code-block-boundary';
import { mellonBlockNoteThemes } from '../utils/note-blocknote-theme';
import { NOTE_IMAGE_MAX_BYTES, blocksForEditor } from '../utils/note-content';
import { filterNoteSlashMenuItems } from '../utils/note-slash-menu';

const blockNoteThemes = mellonBlockNoteThemes();

type NoteEditorProps = {
  fileId: string;
  content: JsonValue;
  remoteRevision: number;
  editable: boolean;
  onBlocksChange: (blocks: JsonValue[]) => void;
  uploadImage: (assetId: string, file: File) => Promise<string>;
};

function NoteEditorInner({
  content,
  remoteRevision,
  editable,
  onBlocksChange,
  uploadImage,
}: NoteEditorProps) {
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
    schema: noteBlockNoteSchema,
    extensions: [noteCodeBlockBoundaryExtension, noteBlockDeleteExtension],
    initialContent:
      initialBlocks.current.length > 0
        ? (initialBlocks.current as Block[])
        : undefined,
    uploadFile,
  });

  const stableOnChange = useCallback(() => {
    onBlocksChangeRef.current(editor.document as unknown as JsonValue[]);
  }, [editor]);

  const remoteRevisionRef = useRef(remoteRevision);
  useEffect(() => {
    if (remoteRevision === remoteRevisionRef.current) return;
    remoteRevisionRef.current = remoteRevision;

    const nextBlocks = blocksForEditor(content);
    if (nextBlocks.length === 0) {
      editor.replaceBlocks(editor.document, [{ type: 'paragraph' }]);
      return;
    }
    editor.replaceBlocks(editor.document, nextBlocks as Block[]);
  }, [content, editor, remoteRevision]);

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
        theme={blockNoteThemes}
        slashMenu={false}
        formattingToolbar={false}
        sideMenu={false}
        onChange={stableOnChange}
      >
        {slashMenu}
        <FormattingToolbarController formattingToolbar={NoteFormattingToolbar} />
        <SideMenuController sideMenu={NoteSideMenu} />
      </BlockNoteView>
    </div>
  );
}

export default memo(NoteEditorInner);
