import { indexById } from '../utils/tree';
import { useWorkspace } from '../store/workspace.store';
import { useFile, useTree } from '@/features/tree/hooks/use-tree';
import {
  markdownPreviewFromContent,
  textFromContent,
} from '@/features/tree/utils/file-content';
import { formatRelativeTime } from '@/features/tree/utils/format-relative-time';
import { CanvasView } from './CanvasView';
import { EditorHeader } from './EditorHeader';
import { EmptyState } from './EmptyState';
import { PlainTextView } from './PlainTextView';

export function MainPane() {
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
          <EditorHeader
            file={file}
            edited={fileData ? formatRelativeTime(fileData.updatedAt) : file.edited}
          />
          {isLoading && (
            <div className="flex flex-1 items-center justify-center text-[13px] text-text-muted">
              Loading…
            </div>
          )}
          {isError && (
            <div className="flex flex-1 items-center justify-center text-[13px] text-text-muted">
              Could not load file.
            </div>
          )}
          {fileData && file.type === 'md' && (
            <PlainTextView text={markdownPreviewFromContent(fileData.content)} />
          )}
          {fileData && file.type === 'txt' && (
            <PlainTextView text={textFromContent(fileData.content)} />
          )}
          {file.type === 'canvas' && <CanvasView />}
        </div>
      )}
    </main>
  );
}
