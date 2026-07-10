import { EditorSkeleton, QueryErrorPane } from '@/common/components/ui';
import { useTranslation } from '@/common/i18n';
import { useFile, useTree } from '@/features/explorer/hooks/use-tree';
import { useNavigation } from '@/features/explorer/store/navigation.store';
import { indexById } from '@/features/explorer/utils/tree';

import { CanvasEditorPane } from './canvas/components/CanvasEditorPane';
import { MarkdownEditorPane } from './markdown/components/MarkdownEditorPane';
import { NoteEditorPane } from './note/components/NoteEditorPane';
import { EditorHeader } from './shared/components/EditorHeader';
import { EmptyState } from './shared/components/EmptyState';
import { TextEditorPane } from './text/components/TextEditorPane';

export function EditorsPane() {
  const { t } = useTranslation();
  const { data: tree = [] } = useTree();
  const selected = useNavigation((s) => s.selected);

  const node = selected ? indexById(tree)[selected] : undefined;
  const file = node && node.type !== 'folder' ? node : undefined;
  const { data: fileData, isLoading, isError, refetch } = useFile(file?.id ?? null);

  return (
    <main className="flex min-w-0 flex-1 flex-col bg-bg-base">
      {!file ? (
        <EmptyState />
      ) : (
        <div className="flex min-h-0 flex-1 flex-col">
          {isLoading && (
            <>
              <EditorHeader file={file} edited={file.edited} />
              <EditorSkeleton />
            </>
          )}
          {isError && (
            <>
              <EditorHeader file={file} edited={file.edited} />
              <QueryErrorPane
                message={t('editors.loadFileFailed')}
                onRetry={() => void refetch()}
              />
            </>
          )}
          {fileData && file.type === 'txt' && (
            <TextEditorPane
              key={file.id}
              file={file}
              fileId={file.id}
              content={fileData.content}
              contentVersion={fileData.contentVersion}
              updatedAt={fileData.updatedAt}
            />
          )}
          {fileData && file.type === 'md' && (
            <MarkdownEditorPane
              key={file.id}
              file={file}
              fileId={file.id}
              content={fileData.content}
              contentVersion={fileData.contentVersion}
              updatedAt={fileData.updatedAt}
            />
          )}
          {fileData && file.type === 'canvas' && (
            <CanvasEditorPane
              key={file.id}
              file={file}
              fileId={file.id}
              content={fileData.content}
              contentVersion={fileData.contentVersion}
              updatedAt={fileData.updatedAt}
            />
          )}
          {fileData && file.type === 'note' && (
            <NoteEditorPane
              key={file.id}
              file={file}
              fileId={file.id}
              content={fileData.content}
              contentVersion={fileData.contentVersion}
              updatedAt={fileData.updatedAt}
            />
          )}
        </div>
      )}
    </main>
  );
}
