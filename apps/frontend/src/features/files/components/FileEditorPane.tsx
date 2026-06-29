import type { JsonValue } from '@mellon/shared';

import {
  countLines,
  countWords,
  markdownContentPayload,
  markdownFromContent,
  textContentPayload,
  textFromContent,
} from '@/features/files/utils/file-content';
import { formatRelativeTime } from '@/features/tree/utils/format-relative-time';
import type { FileNode } from '@/features/tree/types/tree.types';

import { useAutosaveFileContent } from '../hooks/use-autosave-file-content';
import { MarkdownEditor } from '../markdown/MarkdownEditor';
import { TextEditor } from '../text/TextEditor';
import { EditorHeader } from './EditorHeader';

type FileEditorPaneProps = {
  file: FileNode & { type: 'md' | 'txt' };
  fileId: string;
  content: JsonValue;
  updatedAt: string;
};

export function FileEditorPane({ file, fileId, content, updatedAt }: FileEditorPaneProps) {
  const isMarkdown = file.type === 'md';
  const autosave = useAutosaveFileContent({
    fileId,
    content,
    read: isMarkdown ? markdownFromContent : textFromContent,
    build: isMarkdown ? markdownContentPayload : textContentPayload,
  });

  const saveStatus = autosave.isSaving ? 'saving' : autosave.isDirty ? 'dirty' : 'idle';
  const wordCount = isMarkdown ? countWords(autosave.value) : undefined;
  const lineCount = countLines(autosave.value);

  return (
    <>
      <EditorHeader
        file={file}
        edited={formatRelativeTime(updatedAt)}
        wordCount={wordCount}
        lineCount={lineCount}
        saveStatus={saveStatus}
      />
      {isMarkdown ? (
        <MarkdownEditor value={autosave.value} onChange={autosave.onChange} />
      ) : (
        <TextEditor value={autosave.value} onChange={autosave.onChange} />
      )}
    </>
  );
}
