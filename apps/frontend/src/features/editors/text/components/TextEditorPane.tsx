import type { JsonValue } from '@mellon/shared';

import { ConflictBanner } from '@/common/components/ConflictBanner';
import { PresenceBanner } from '@/common/components/PresenceBanner';
import { formatRelativeTime, useTranslation } from '@/common/i18n';
import type { FileNode } from '@/features/explorer/types/tree.types';
import {
  useFilePresence,
  useFilePresenceEmitter,
} from '@/features/realtime/hooks/use-file-presence';
import { SyncedFileBanner } from '@/features/sync/components/SyncedFileBanner';
import { useFileDivergence } from '@/features/sync/hooks/use-sync-badge-sets';
import { useWorkspaceCanEdit } from '@/features/workspaces/hooks/use-workspace-can-edit';

import { EditorHeader } from '../../shared/components/EditorHeader';
import { useAutosaveContent } from '../../shared/hooks/use-autosave-content';
import { countLines } from '../../shared/utils/editor-metrics';
import { textContentPayload, textFromContent } from '../utils/text-content';
import { TextEditor } from './TextEditor';

type TextEditorPaneProps = {
  file: FileNode & { type: 'txt' };
  fileId: string;
  content: JsonValue;
  contentVersion: number;
  updatedAt: string;
};

export function TextEditorPane({
  file,
  fileId,
  content,
  contentVersion,
  updatedAt,
}: TextEditorPaneProps) {
  const { locale } = useTranslation();
  const viewers = useFilePresence(fileId);
  const workspaceCanEdit = useWorkspaceCanEdit();
  const divergence = useFileDivergence(fileId);
  const canEdit = workspaceCanEdit;
  const autosave = useAutosaveContent({
    fileId,
    content,
    contentVersion,
    read: textFromContent,
    build: textContentPayload,
    enabled: canEdit,
  });
  useFilePresenceEmitter(fileId, autosave.isDirty ? 'editing' : 'viewing');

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
        lineCount={countLines(autosave.value)}
        saveStatus={saveStatus}
      />
      {divergence !== null && <SyncedFileBanner fileId={fileId} divergence={divergence} />}
      <PresenceBanner viewers={viewers} />
      {autosave.conflict && (
        <ConflictBanner
          conflict={autosave.conflict}
          onReload={() => autosave.resolveConflict('reload')}
          onKeepMine={() => autosave.resolveConflict('keepMine')}
        />
      )}
      <TextEditor value={autosave.value} onChange={autosave.onChange} readOnly={!canEdit} />
    </>
  );
}
