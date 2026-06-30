import { indexById } from '@/features/explorer/utils/tree';
import { useNavigation } from '@/features/explorer/store/navigation.store';
import { useFile, useTree } from '@/features/explorer/hooks/use-tree';

import { CanvasEditorPane } from './canvas/components/CanvasEditorPane';
import { MarkdownEditorPane } from './markdown/components/MarkdownEditorPane';
import { TextEditorPane } from './text/components/TextEditorPane';
import { EditorHeader } from './shared/components/EditorHeader';
import { EmptyState } from './shared/components/EmptyState';

export function EditorsPane() {
  const { data: tree = [] } = useTree();
  const selected = useNavigation((s) => s.selected);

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
          {fileData && file.type === 'txt' && (
            <TextEditorPane
              file={file}
              fileId={file.id}
              content={fileData.content}
              updatedAt={fileData.updatedAt}
            />
          )}
          {fileData && file.type === 'md' && (
            <MarkdownEditorPane
              file={file}
              fileId={file.id}
              content={fileData.content}
              updatedAt={fileData.updatedAt}
            />
          )}
          {fileData && file.type === 'canvas' && (
            <CanvasEditorPane
              file={file}
              fileId={file.id}
              content={fileData.content}
              updatedAt={fileData.updatedAt}
            />
          )}
        </div>
      )}
    </main>
  );
}
