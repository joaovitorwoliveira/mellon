import { CaptureUpdateAction, Excalidraw } from '@excalidraw/excalidraw';
import type { OrderedExcalidrawElement } from '@excalidraw/excalidraw/element/types';
import type {
  AppState,
  BinaryFiles,
  ExcalidrawImperativeAPI,
  PointerDownState,
} from '@excalidraw/excalidraw/types';
import { memo, useCallback, useEffect, useLayoutEffect, useRef } from 'react';

import type { CanvasAwarenessPayload, CanvasElementLike, JsonValue } from '@mellon/shared';

import '@excalidraw/excalidraw/index.css';
import '../styles/canvas-excalidraw.css';

import { useAppPrefs } from '@/features/prefs/store/app-prefs.store';

import { LibraryPanel } from '../library/components/LibraryPanel';
import { canvasContentFromJson, canvasInitialData } from '../utils/canvas-content';
import {
  MELLON_EXCALIDRAW_UI_OPTIONS,
  mellonCanvasBackground,
} from '../utils/canvas-excalidraw-config';

if (typeof window !== 'undefined') {
  (window as Window & { EXCALIDRAW_ASSET_PATH?: string }).EXCALIDRAW_ASSET_PATH = '/';
}

type CanvasEditorProps = {
  fileId: string;
  content: JsonValue;
  hydratedFiles: BinaryFiles;
  liveElements?: CanvasElementLike[] | null;
  peers?: CanvasAwarenessPayload[];
  onChange: (
    elements: readonly OrderedExcalidrawElement[],
    appState: AppState,
    files: BinaryFiles,
  ) => void;
  onPointerUp?: (activeTool: AppState['activeTool'], pointerDownState: PointerDownState) => void;
  onPointerUpdate?: (payload: {
    pointer: { x: number; y: number; tool: 'pointer' | 'laser' };
    button: 'down' | 'up';
    pointersMap: Map<number, { x: number; y: number }>;
  }) => void;
  viewModeEnabled?: boolean;
  queueCommit: () => void;
};

function applyCanvasBackground(api: ExcalidrawImperativeAPI) {
  api.updateScene({
    appState: {
      viewBackgroundColor: mellonCanvasBackground(),
    },
    captureUpdate: CaptureUpdateAction.NEVER,
  });
}

function scheduleCanvasBackground(api: ExcalidrawImperativeAPI) {
  applyCanvasBackground(api);
  requestAnimationFrame(() => {
    applyCanvasBackground(api);
  });
}

function fitSceneToContent(api: ExcalidrawImperativeAPI) {
  const targets = api
    .getSceneElements()
    .filter((element) => !element.id.startsWith('starter-library-'));
  if (targets.length === 0) return;
  api.scrollToContent(targets, { fitToContent: true });
}

function CanvasEditorInner({
  content,
  hydratedFiles,
  liveElements,
  peers = [],
  onChange,
  onPointerUp,
  onPointerUpdate,
  viewModeEnabled,
  queueCommit,
}: CanvasEditorProps) {
  const theme = useAppPrefs((s) => s.theme);
  const initialDataRef = useRef(canvasInitialData(content, theme, hydratedFiles));
  const apiRef = useRef<ExcalidrawImperativeAPI | null>(null);
  const onChangeRef = useRef(onChange);
  const onPointerUpRef = useRef(onPointerUp);
  const liveKeyRef = useRef('');
  onChangeRef.current = onChange;
  onPointerUpRef.current = onPointerUp;

  const stableOnChange = useCallback(
    (elements: readonly OrderedExcalidrawElement[], appState: AppState, files: BinaryFiles) => {
      onChangeRef.current(elements, appState, files);
    },
    [],
  );

  const stableOnPointerUp = useCallback(
    (activeTool: AppState['activeTool'], pointerDownState: PointerDownState) => {
      onPointerUpRef.current?.(activeTool, pointerDownState);
    },
    [],
  );

  useLayoutEffect(() => {
    const api = apiRef.current;
    if (!api) return;
    scheduleCanvasBackground(api);
  }, [theme]);

  useEffect(() => {
    const api = apiRef.current;
    if (!api) return;
    const files = Object.values(hydratedFiles);
    if (files.length === 0) return;
    api.addFiles(files);
  }, [hydratedFiles]);

  useEffect(() => {
    if (!liveElements) return;
    const liveKey = JSON.stringify(liveElements);
    if (liveKey === liveKeyRef.current) return;
    liveKeyRef.current = liveKey;

    const api = apiRef.current;
    if (!api) return;

    api.updateScene({
      elements: liveElements as unknown as readonly OrderedExcalidrawElement[],
      captureUpdate: CaptureUpdateAction.NEVER,
    });
    scheduleCanvasBackground(api);
    requestAnimationFrame(() => {
      if (apiRef.current !== api) return;
      fitSceneToContent(api);
    });
  }, [liveElements]);

  useEffect(() => {
    if (liveElements) return;
    const api = apiRef.current;
    if (!api) return;
    const parsed = canvasContentFromJson(content);
    api.updateScene({
      elements: parsed.elements as unknown as readonly OrderedExcalidrawElement[],
      captureUpdate: CaptureUpdateAction.NEVER,
    });
    scheduleCanvasBackground(api);
    requestAnimationFrame(() => {
      if (apiRef.current !== api) return;
      fitSceneToContent(api);
    });
  }, [content, liveElements]);

  useEffect(() => {
    const api = apiRef.current;
    if (!api) return;
    const collaborators = new Map();
    for (const peer of peers) {
      if (!peer.pointer) continue;
      collaborators.set(peer.userId, {
        username: peer.userName,
        pointer: { x: peer.pointer.x, y: peer.pointer.y, tool: 'pointer' as const },
      });
    }
    api.updateScene({
      collaborators,
      captureUpdate: CaptureUpdateAction.NEVER,
    });
  }, [peers]);

  const handleApi = useCallback((api: ExcalidrawImperativeAPI) => {
    apiRef.current = api;
    requestAnimationFrame(() => {
      if (apiRef.current !== api) return;
      fitSceneToContent(api);
      scheduleCanvasBackground(api);
    });
  }, []);

  const renderTopRightUI = useCallback(
    () => <LibraryPanel apiRef={apiRef} queueCommit={queueCommit} disabled={!!viewModeEnabled} />,
    [queueCommit, viewModeEnabled],
  );

  return (
    <div className="mellon-canvas-editor relative min-h-0 flex-1 [&_.excalidraw]:h-full">
      <Excalidraw
        excalidrawAPI={handleApi}
        initialData={initialDataRef.current}
        onChange={stableOnChange}
        onPointerUp={stableOnPointerUp}
        onPointerUpdate={onPointerUpdate}
        isCollaborating={peers.length > 0}
        theme={theme}
        UIOptions={MELLON_EXCALIDRAW_UI_OPTIONS}
        aiEnabled={false}
        viewModeEnabled={viewModeEnabled}
        renderTopRightUI={renderTopRightUI}
      />
    </div>
  );
}

export default memo(CanvasEditorInner);
