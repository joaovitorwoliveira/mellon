import { lazy, Suspense, useEffect, useRef, useState } from 'react';

import type { JsonValue, NoteAssetRef } from '@mellon/shared';

import { ConflictBanner } from '@/common/components/ConflictBanner';
import { PresenceBanner } from '@/common/components/PresenceBanner';
import { EditorSkeleton } from '@/common/components/ui';
import { formatRelativeTime, useTranslation } from '@/common/i18n';
import type { FileNode } from '@/features/explorer/types/tree.types';
import {
  useFilePresence,
  useFilePresenceEmitter,
} from '@/features/realtime/hooks/use-file-presence';
import { useWorkspaceCanEdit } from '@/features/workspaces/hooks/use-workspace-can-edit';

import { EditorHeader } from '../../shared/components/EditorHeader';
import { useAutosaveNote } from '../hooks/use-autosave-note';
import { useNoteAssetUploads } from '../hooks/use-note-asset-uploads';
import { notePersistedSnapshotKey } from '../utils/note-content';

const NoteEditor = lazy(() => import('./NoteEditor'));

type NoteEditorPaneProps = {
  file: FileNode & { type: 'note' };
  fileId: string;
  content: JsonValue;
  contentVersion: number;
  updatedAt: string;
};

export function NoteEditorPane({
  file,
  fileId,
  content,
  contentVersion,
  updatedAt,
}: NoteEditorPaneProps) {
  const { locale } = useTranslation();
  const [editorContent, setEditorContent] = useState(content);
  const [remoteRevision, setRemoteRevision] = useState(0);
  const viewers = useFilePresence(fileId);
  const canEdit = useWorkspaceCanEdit();

  const getResolvedAssetsRef = useRef<() => Record<string, NoteAssetRef>>(() => ({}));
  const getUrlToAssetIdRef = useRef<() => Record<string, string>>(() => ({}));

  const appliedKeyRef = useRef(notePersistedSnapshotKey(content));

  const autosave = useAutosaveNote({
    fileId,
    content,
    contentVersion,
    onSaved: (savedKey) => {
      appliedKeyRef.current = savedKey;
    },
    getResolvedAssets: () => getResolvedAssetsRef.current(),
    getUrlToAssetId: () => getUrlToAssetIdRef.current(),
    enabled: canEdit,
  });

  useFilePresenceEmitter(fileId, autosave.isDirty ? 'editing' : 'viewing');

  const uploads = useNoteAssetUploads(fileId, content, autosave.queueSave);
  getResolvedAssetsRef.current = uploads.getResolvedAssets;
  getUrlToAssetIdRef.current = uploads.getUrlToAssetId;

  useEffect(() => {
    if (autosave.isDirty) return;

    const incomingKey = notePersistedSnapshotKey(content);
    if (incomingKey === appliedKeyRef.current) return;

    appliedKeyRef.current = incomingKey;
    setEditorContent(content);
    setRemoteRevision((revision) => revision + 1);
  }, [autosave.isDirty, content]);

  const saveStatus = autosave.conflict
    ? 'error'
    : autosave.saveError
      ? 'error'
      : autosave.isSaving
        ? 'saving'
        : autosave.isDirty
          ? 'dirty'
          : 'idle';

  return (
    <>
      <EditorHeader
        file={file}
        edited={formatRelativeTime(updatedAt, locale)}
        saveStatus={saveStatus}
      />
      <PresenceBanner viewers={viewers} />
      {autosave.conflict && (
        <ConflictBanner
          conflict={autosave.conflict}
          onReload={() =>
            autosave.resolveConflict('reload', (next) => {
              appliedKeyRef.current = notePersistedSnapshotKey(next);
              setEditorContent(next);
              setRemoteRevision((revision) => revision + 1);
            })
          }
          onKeepMine={() =>
            autosave.resolveConflict('keepMine', (next) => {
              appliedKeyRef.current = notePersistedSnapshotKey(next);
              setEditorContent(next);
            })
          }
        />
      )}
      <Suspense fallback={<EditorSkeleton />}>
        <NoteEditor
          key={fileId}
          fileId={fileId}
          content={editorContent}
          remoteRevision={remoteRevision}
          editable={canEdit}
          onBlocksChange={autosave.onBlocksChange}
          uploadImage={uploads.uploadImage}
        />
      </Suspense>
    </>
  );
}
