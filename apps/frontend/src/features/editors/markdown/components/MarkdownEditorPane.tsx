import type { JsonValue } from '@mellon/shared';

import { formatRelativeTime } from '@/features/explorer/utils/format-relative-time';
import type { FileNode } from '@/features/explorer/types/tree.types';

import { useAutosaveContent } from '../../shared/hooks/use-autosave-content';
import { EditorHeader } from '../../shared/components/EditorHeader';
import { countLines, countWords } from '../../shared/utils/editor-metrics';
import { markdownContentPayload, markdownFromContent } from '../utils/markdown-content';
import { MarkdownEditor } from './MarkdownEditor';

type MarkdownEditorPaneProps = {
  file: FileNode & { type: 'md' };
  fileId: string;
  content: JsonValue;
  updatedAt: string;
};

export function MarkdownEditorPane({ file, fileId, content, updatedAt }: MarkdownEditorPaneProps) {
  const autosave = useAutosaveContent({
    fileId,
    content,
    read: markdownFromContent,
    build: markdownContentPayload,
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
        wordCount={countWords(autosave.value)}
        lineCount={countLines(autosave.value)}
        saveStatus={saveStatus}
      />
      <MarkdownEditor value={autosave.value} onChange={autosave.onChange} />
    </>
  );
}
