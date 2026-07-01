import type { JsonValue } from '@mellon/shared';

import { ConflictBanner } from '@/common/components/ConflictBanner';
import { PresenceBanner } from '@/common/components/PresenceBanner';
import { formatRelativeTime } from '@/features/explorer/utils/format-relative-time';
import type { FileNode } from '@/features/explorer/types/tree.types';
import {
  useFilePresence,
  useFilePresenceEmitter,
} from '@/features/realtime/hooks/use-file-presence';

import { useWorkspaceCanEdit } from '@/features/workspaces/hooks/use-workspace-can-edit';

import { useAutosaveContent } from '../../shared/hooks/use-autosave-content';
import { EditorHeader } from '../../shared/components/EditorHeader';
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
  const viewers = useFilePresence(fileId);
  useFilePresenceEmitter(fileId);

  const canEdit = useWorkspaceCanEdit();
  const autosave = useAutosaveContent({
    fileId,
    content,
    contentVersion,
    read: textFromContent,
    build: textContentPayload,
    enabled: canEdit,
  });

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
        edited={formatRelativeTime(updatedAt)}
        lineCount={countLines(autosave.value)}
        saveStatus={saveStatus}
      />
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
