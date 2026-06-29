import { indexById } from '@/features/tree/utils/tree';
import { useWorkspace } from '@/features/shell/store/workspace.store';
import { useFile, useTree } from '@/features/tree/hooks/use-tree';
import { formatRelativeTime } from '@/features/tree/utils/format-relative-time';

import { CanvasView } from './canvas/CanvasView';
import { EditorHeader } from './components/EditorHeader';
import { EmptyState } from './components/EmptyState';
import { FileEditorPane } from './components/FileEditorPane';

export function FilesPane() {
  const { data: tree = [] } = useTree();
  const selected = useWorkspace((s) => s.selected);

  const node = selected ? indexById(tree)[selected] : undefined;
  const file = node && node.type !== 'folder' ? node : undefined;
  const { data: fileData, isLoading, isError } = useFile(file?.id ?? null);

  return (
    <main className="flex min-w-0 flex-1 flex-col bg-bg-base">
      {!file ? (
        <EmptyState />
      ) : (
        <div className="flex min-h-0 flex-1 flex-col">
          {isLoading && (
            <>
              <EditorHeader file={file} edited={file.edited} />
              <div className="flex flex-1 items-center justify-center text-[13px] text-text-muted">
                Loading…
              </div>
            </>
          )}
          {isError && (
            <>
              <EditorHeader file={file} edited={file.edited} />
              <div className="flex flex-1 items-center justify-center text-[13px] text-text-muted">
                Could not load file.
              </div>
            </>
          )}
          {fileData && (file.type === 'md' || file.type === 'txt') && (
            <FileEditorPane
              file={file}
              fileId={file.id}
              content={fileData.content}
              updatedAt={fileData.updatedAt}
            />
          )}
          {fileData && file.type === 'canvas' && (
            <>
              <EditorHeader
                file={file}
                edited={formatRelativeTime(fileData.updatedAt)}
              />
              <CanvasView />
            </>
          )}
        </div>
      )}
    </main>
  );
}
