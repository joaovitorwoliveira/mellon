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

import { useTranslation } from '@/common/i18n';
import { toast } from '@/common/store/toast.store';

import '../styles/note-blocknote.css';

import { noteBlockDeleteExtension } from '../utils/note-block-delete-extension';
import { noteBlockNoteSchema, type NoteEditor } from '../utils/note-blocknote-schema';
import { mellonBlockNoteThemes } from '../utils/note-blocknote-theme';
import { noteCodeBlockBoundaryExtension } from '../utils/note-code-block-boundary';
import { blocksForEditor, NOTE_IMAGE_MAX_BYTES } from '../utils/note-content';
import { filterNoteSlashMenuItems } from '../utils/note-slash-menu';
import { useNoteWikiLinkMenu } from '../utils/note-wiki-link-menu';
import { NoteFormattingToolbar } from './NoteFormattingToolbar';
import { NoteSideMenu } from './NoteSideMenu';

const blockNoteThemes = mellonBlockNoteThemes();

type NoteEditorProps = {
  fileId: string;
  content: JsonValue;
  remoteRevision: number;
  editable: boolean;
  onBlocksChange: (blocks: JsonValue[]) => void;
  uploadImage: (assetId: string, file: File) => Promise<string>;
};

function NoteWikiLinkMenuController({
  editor,
  editable,
}: {
  editor: NoteEditor;
  editable: boolean;
}) {
  const wikiLinkMenu = useNoteWikiLinkMenu(editor);
  if (!editable) return null;

  return (
    <SuggestionMenuController
      triggerCharacter="["
      shouldOpen={wikiLinkMenu.shouldOpen}
      getItems={wikiLinkMenu.getItems}
      suggestionMenuComponent={wikiLinkMenu.suggestionMenuComponent}
      onItemClick={wikiLinkMenu.onItemClick}
    />
  );
}

function NoteEditorInner({
  content,
  remoteRevision,
  editable,
  onBlocksChange,
  uploadImage,
}: NoteEditorProps) {
  const { t } = useTranslation();
  const initialBlocks = useRef(blocksForEditor(content));
  const onBlocksChangeRef = useRef(onBlocksChange);
  const uploadImageRef = useRef(uploadImage);
  onBlocksChangeRef.current = onBlocksChange;
  uploadImageRef.current = uploadImage;

  const uploadFile = useCallback(
    async (file: File) => {
      if (file.size > NOTE_IMAGE_MAX_BYTES) {
        const message = t('editors.note.imageTooLarge');
        toast.error(message);
        throw new Error(message);
      }
      const assetId = crypto.randomUUID();
      return uploadImageRef.current(assetId, file);
    },
    [t],
  );

  const editor = useCreateBlockNote({
    schema: noteBlockNoteSchema,
    extensions: [noteCodeBlockBoundaryExtension, noteBlockDeleteExtension],
    initialContent:
      initialBlocks.current.length > 0 ? (initialBlocks.current as Block[]) : undefined,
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
        <NoteWikiLinkMenuController editor={editor} editable={editable} />
        <FormattingToolbarController formattingToolbar={NoteFormattingToolbar} />
        <SideMenuController sideMenu={NoteSideMenu} />
      </BlockNoteView>
    </div>
  );
}

export default memo(NoteEditorInner);
