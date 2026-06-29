import { indexById } from '../lib/tree';
import { useWorkspace } from '../store/workspace.store';
import { CanvasView } from './CanvasView';
import { EditorHeader } from './EditorHeader';
import { EmptyState } from './EmptyState';
import { MarkdownView } from './MarkdownView';
import { PlainTextView } from './PlainTextView';

export function MainPane() {
  const tree = useWorkspace((s) => s.tree);
  const selected = useWorkspace((s) => s.selected);

  const node = selected ? indexById(tree)[selected] : undefined;
  const file = node && node.type !== 'folder' ? node : undefined;

  return (
    <main className="flex min-w-0 flex-1 flex-col bg-bg-base">
      {!file ? (
        <EmptyState />
      ) : (
        <div className="flex min-h-0 flex-1 flex-col">
          <EditorHeader file={file} />
          {file.type === 'md' && <MarkdownView content={file.content} />}
          {file.type === 'txt' && <PlainTextView text={file.content} />}
          {file.type === 'canvas' && <CanvasView />}
        </div>
      )}
    </main>
  );
}
