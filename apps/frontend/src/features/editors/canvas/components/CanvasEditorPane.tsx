import type { OrderedExcalidrawElement } from '@excalidraw/excalidraw/element/types';
import type { AppState, BinaryFiles } from '@excalidraw/excalidraw/types';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';

import type { CanvasFileRef, JsonValue } from '@mellon/shared';

import { PresenceBanner } from '@/common/components/PresenceBanner';
import { CanvasSkeleton } from '@/common/components/ui';
import { formatRelativeTime, useTranslation } from '@/common/i18n';
import type { FileNode } from '@/features/explorer/types/tree.types';
import {
  useFilePresence,
  useFilePresenceEmitter,
} from '@/features/realtime/hooks/use-file-presence';
import { useWorkspaceCanEdit } from '@/features/workspaces/hooks/use-workspace-can-edit';

import { EditorHeader } from '../../shared/components/EditorHeader';
import { useCanvasAssetUploads } from '../hooks/use-canvas-asset-uploads';
import { useCanvasLiveSession } from '../hooks/use-canvas-live-session';
import {
  canvasContentFromJson,
  extractHydratedCanvasFiles,
  hydrateCanvasFiles,
} from '../utils/canvas-content';

const CanvasEditor = lazy(() => import('./CanvasEditor'));

type CanvasEditorPaneProps = {
  file: FileNode & { type: 'canvas' };
  fileId: string;
  content: JsonValue;
  contentVersion: number;
  updatedAt: string;
};

export function CanvasEditorPane({
  file,
  fileId,
  content,
  contentVersion,
  updatedAt,
}: CanvasEditorPaneProps) {
  const { t, locale } = useTranslation();
  const [hydratedFiles, setHydratedFiles] = useState<BinaryFiles | null>(null);
  const [hydrateError, setHydrateError] = useState<string | null>(null);
  const initialContentRef = useRef(content);
  initialContentRef.current = content;
  const viewers = useFilePresence(fileId);
  const canEdit = useWorkspaceCanEdit();

  const getResolvedFileRefsRef = useRef<() => Record<string, CanvasFileRef>>(() => ({}));

  const live = useCanvasLiveSession({
    fileId,
    content,
    contentVersion,
    getResolvedFileRefs: () => getResolvedFileRefsRef.current(),
    enabled: true,
    canEdit,
  });

  useFilePresenceEmitter(fileId, live.isSyncing ? 'editing' : 'viewing');

  const sessionContent: JsonValue = live.sessionReady
    ? {
        elements: live.scene.elements as unknown as JsonValue[],
        appState: canvasContentFromJson(content).appState,
        files: live.scene.files,
      }
    : content;

  const uploads = useCanvasAssetUploads(fileId, sessionContent, live.queueCommit);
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
        if (!cancelled) setHydrateError(t('editors.canvas.imagesLoadFailed'));
      });

    return () => {
      cancelled = true;
    };
  }, [fileId, t]);

  useEffect(() => {
    if (!live.sessionReady) return;
    const refs = live.scene.hydratedFiles;
    const ids = Object.keys(refs);
    if (ids.length === 0) return;

    let cancelled = false;
    void hydrateCanvasFiles(refs)
      .then((files) => {
        if (!cancelled) {
          setHydratedFiles((prev) => ({ ...(prev ?? {}), ...files }));
        }
      })
      .catch(() => {
        if (!cancelled) setHydrateError(t('editors.canvas.imagesLoadFailed'));
      });

    return () => {
      cancelled = true;
    };
  }, [live.scene.hydratedFiles, live.sessionReady, t]);

  const trackFilesRef = useRef(uploads.trackFiles);
  trackFilesRef.current = uploads.trackFiles;
  const onChangeRef = useRef(live.onChange);
  onChangeRef.current = live.onChange;

  const handleChange = useCallback(
    (elements: readonly OrderedExcalidrawElement[], appState: AppState, files: BinaryFiles) => {
      trackFilesRef.current(files);
      onChangeRef.current(elements, appState, files);
    },
    [],
  );

  const saveStatus = live.isSyncing ? 'saving' : 'idle';

  return (
    <>
      <EditorHeader
        file={file}
        edited={formatRelativeTime(updatedAt, locale)}
        saveStatus={saveStatus}
      />
      <PresenceBanner viewers={viewers} />
      {hydrateError ? (
        <div className="flex flex-1 items-center justify-center text-[13px] text-red-400">
          {hydrateError}
        </div>
      ) : hydratedFiles === null ? (
        <CanvasSkeleton />
      ) : (
        <Suspense fallback={<CanvasSkeleton />}>
          <CanvasEditor
            key={fileId}
            fileId={fileId}
            content={sessionContent}
            hydratedFiles={hydratedFiles}
            liveElements={live.sessionReady ? live.scene.elements : null}
            peers={live.peers}
            onChange={handleChange}
            onPointerUp={() => live.onPointerUp()}
            onPointerUpdate={live.onPointerUpdate}
            viewModeEnabled={!canEdit}
            queueCommit={live.queueCommit}
          />
        </Suspense>
      )}
    </>
  );
}
