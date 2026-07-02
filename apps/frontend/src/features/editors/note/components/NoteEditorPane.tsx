import { lazy, Suspense, useEffect, useRef, useState } from 'react';

import type { JsonValue, NoteAssetRef } from '@mellon/shared';

import { ConflictBanner } from '@/common/components/ConflictBanner';
import { PresenceBanner } from '@/common/components/PresenceBanner';
import { EditorSkeleton } from '@/common/components/ui';
import type { FileNode } from '@/features/explorer/types/tree.types';
import { formatRelativeTime } from '@/features/explorer/utils/format-relative-time';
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
  const [remoteContent, setRemoteContent] = useState(content);
  const viewers = useFilePresence(fileId);
  const canEdit = useWorkspaceCanEdit();

  useFilePresenceEmitter(fileId);

  const getResolvedAssetsRef = useRef<() => Record<string, NoteAssetRef>>(() => ({}));
  const getUrlToAssetIdRef = useRef<() => Record<string, string>>(() => ({}));

  const autosave = useAutosaveNote({
    fileId,
    content: remoteContent,
    contentVersion,
    getResolvedAssets: () => getResolvedAssetsRef.current(),
    getUrlToAssetId: () => getUrlToAssetIdRef.current(),
    enabled: canEdit,
  });

  const uploads = useNoteAssetUploads(fileId, remoteContent, autosave.queueSave);
  getResolvedAssetsRef.current = uploads.getResolvedAssets;
  getUrlToAssetIdRef.current = uploads.getUrlToAssetId;

  useEffect(() => {
    if (autosave.isDirty) return;
    setRemoteContent(content);
  }, [content, autosave.isDirty]);

  const saveStatus = autosave.conflict
    ? 'error'
    : autosave.saveError
      ? 'error'
      : autosave.isSaving
        ? 'saving'
        : autosave.isDirty
          ? 'dirty'
          : 'idle';

  const contentKey = notePersistedSnapshotKey(remoteContent);

  return (
    <>
      <EditorHeader file={file} edited={formatRelativeTime(updatedAt)} saveStatus={saveStatus} />
      <PresenceBanner viewers={viewers} />
      {autosave.conflict && (
        <ConflictBanner
          conflict={autosave.conflict}
          onReload={() => autosave.resolveConflict('reload', (next) => setRemoteContent(next))}
          onKeepMine={() => autosave.resolveConflict('keepMine', (next) => setRemoteContent(next))}
        />
      )}
      <Suspense fallback={<EditorSkeleton />}>
        <NoteEditor
          key={fileId}
          fileId={fileId}
          content={remoteContent}
          contentKey={contentKey}
          isDirty={autosave.isDirty}
          editable={canEdit}
          onBlocksChange={autosave.onBlocksChange}
          uploadImage={uploads.uploadImage}
        />
      </Suspense>
    </>
  );
}
