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
import { countLines, countWords } from '../../shared/utils/editor-metrics';
import { markdownContentPayload, markdownFromContent } from '../utils/markdown-content';
import { MarkdownEditor } from './MarkdownEditor';

type MarkdownEditorPaneProps = {
  file: FileNode & { type: 'md' };
  fileId: string;
  content: JsonValue;
  contentVersion: number;
  updatedAt: string;
};

export function MarkdownEditorPane({
  file,
  fileId,
  content,
  contentVersion,
  updatedAt,
}: MarkdownEditorPaneProps) {
  const { locale } = useTranslation();
  const viewers = useFilePresence(fileId);
  const workspaceCanEdit = useWorkspaceCanEdit();
  const divergence = useFileDivergence(fileId);
  const canEdit = workspaceCanEdit;
  const autosave = useAutosaveContent({
    fileId,
    content,
    contentVersion,
    read: markdownFromContent,
    build: markdownContentPayload,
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
        wordCount={countWords(autosave.value)}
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
      <MarkdownEditor value={autosave.value} onChange={autosave.onChange} readOnly={!canEdit} />
    </>
  );
}
