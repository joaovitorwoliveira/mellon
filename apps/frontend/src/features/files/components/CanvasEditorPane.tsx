import { lazy, Suspense } from 'react';
import type { JsonValue } from '@mellon/shared';

import { formatRelativeTime } from '@/features/tree/utils/format-relative-time';
import type { FileNode } from '@/features/tree/types/tree.types';

import { useAutosaveCanvas } from '../hooks/use-autosave-canvas';
import { EditorHeader } from './EditorHeader';

const CanvasEditor = lazy(() => import('../canvas/CanvasEditor'));

type CanvasEditorPaneProps = {
  file: FileNode & { type: 'canvas' };
  fileId: string;
  content: JsonValue;
  updatedAt: string;
};

export function CanvasEditorPane({ file, fileId, content, updatedAt }: CanvasEditorPaneProps) {
  const autosave = useAutosaveCanvas({ fileId, content });

  const saveStatus = autosave.isSaving ? 'saving' : autosave.isDirty ? 'dirty' : 'idle';

  return (
    <>
      <EditorHeader
        file={file}
        edited={formatRelativeTime(updatedAt)}
        saveStatus={saveStatus}
      />
      <Suspense
        fallback={
          <div className="flex flex-1 items-center justify-center text-[13px] text-text-muted">
            Loading…
          </div>
        }
      >
        <CanvasEditor
          key={fileId}
          fileId={fileId}
          content={content}
          onChange={autosave.onChange}
        />
      </Suspense>
    </>
  );
}
