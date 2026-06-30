import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import type { AppState, BinaryFiles } from '@excalidraw/excalidraw/types';
import type { OrderedExcalidrawElement } from '@excalidraw/excalidraw/element/types';
import type { CanvasFileRef, JsonValue } from '@mellon/shared';

import { formatRelativeTime } from '@/features/explorer/utils/format-relative-time';
import type { FileNode } from '@/features/explorer/types/tree.types';

import { EditorHeader } from '../../shared/components/EditorHeader';
import { useAutosaveCanvas } from '../hooks/use-autosave-canvas';
import { useCanvasAssetUploads } from '../hooks/use-canvas-asset-uploads';
import {
  extractHydratedCanvasFiles,
  hydrateCanvasFiles,
} from '../utils/canvas-content';

const CanvasEditor = lazy(() => import('./CanvasEditor'));

type CanvasEditorPaneProps = {
  file: FileNode & { type: 'canvas' };
  fileId: string;
  content: JsonValue;
  updatedAt: string;
};

export function CanvasEditorPane({ file, fileId, content, updatedAt }: CanvasEditorPaneProps) {
  const [hydratedFiles, setHydratedFiles] = useState<BinaryFiles | null>(null);
  const [hydrateError, setHydrateError] = useState<string | null>(null);
  const initialContentRef = useRef(content);
  initialContentRef.current = content;

  const getResolvedFileRefsRef = useRef<() => Record<string, CanvasFileRef>>(() => ({}));

  const autosave = useAutosaveCanvas({
    fileId,
    content,
    getResolvedFileRefs: () => getResolvedFileRefsRef.current(),
  });

  const uploads = useCanvasAssetUploads(fileId, content, autosave.queueSave);
  getResolvedFileRefsRef.current = uploads.getResolvedFileRefs;

  useEffect(() => {
    let cancelled = false;
    setHydratedFiles(null);
    setHydrateError(null);

    const refs = extractHydratedCanvasFiles(initialContentRef.current);
    const ids = Object.keys(refs);

    if (ids.length === 0) {
      setHydratedFiles({});
      return;
    }

    void hydrateCanvasFiles(refs)
      .then((files) => {
        if (!cancelled) setHydratedFiles(files);
      })
      .catch(() => {
        if (!cancelled) setHydrateError('Failed to load canvas images');
      });

    return () => {
      cancelled = true;
    };
  }, [fileId]);

  const trackFilesRef = useRef(uploads.trackFiles);
  trackFilesRef.current = uploads.trackFiles;
  const onChangeRef = useRef(autosave.onChange);
  onChangeRef.current = autosave.onChange;

  const handleChange = useCallback(
    (
      elements: readonly OrderedExcalidrawElement[],
      appState: AppState,
      files: BinaryFiles,
    ) => {
      trackFilesRef.current(files);
      onChangeRef.current(elements, appState, files);
    },
    [],
  );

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
        saveStatus={saveStatus}
      />
      {hydrateError ? (
        <div className="flex flex-1 items-center justify-center text-[13px] text-red-400">
          {hydrateError}
        </div>
      ) : hydratedFiles === null ? (
        <div className="flex flex-1 items-center justify-center text-[13px] text-text-muted">
          Loading…
        </div>
      ) : (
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
            hydratedFiles={hydratedFiles}
            onChange={handleChange}
          />
        </Suspense>
      )}
    </>
  );
}
