import type { JsonValue } from '@mellon/shared';

import { formatRelativeTime } from '@/features/explorer/utils/format-relative-time';
import type { FileNode } from '@/features/explorer/types/tree.types';

import { useAutosaveContent } from '../../shared/hooks/use-autosave-content';
import { EditorHeader } from '../../shared/components/EditorHeader';
import { countLines } from '../../shared/utils/editor-metrics';
import { textContentPayload, textFromContent } from '../utils/text-content';
import { TextEditor } from './TextEditor';

type TextEditorPaneProps = {
  file: FileNode & { type: 'txt' };
  fileId: string;
  content: JsonValue;
  updatedAt: string;
};

export function TextEditorPane({ file, fileId, content, updatedAt }: TextEditorPaneProps) {
  const autosave = useAutosaveContent({
    fileId,
    content,
    read: textFromContent,
    build: textContentPayload,
  });

  const saveStatus = autosave.saveError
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
      <TextEditor value={autosave.value} onChange={autosave.onChange} />
    </>
  );
}
