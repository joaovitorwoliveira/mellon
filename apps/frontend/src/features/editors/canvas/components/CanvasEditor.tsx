import { Excalidraw } from '@excalidraw/excalidraw';
import type { OrderedExcalidrawElement } from '@excalidraw/excalidraw/element/types';
import type { AppState, BinaryFiles, ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types';
import { memo, useCallback, useEffect, useLayoutEffect, useRef } from 'react';

import type { JsonValue } from '@mellon/shared';

import '@excalidraw/excalidraw/index.css';
import '../styles/canvas-excalidraw.css';

import { useAppPrefs } from '@/features/prefs/store/app-prefs.store';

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
  isDirty: boolean;
  onChange: (
    elements: readonly OrderedExcalidrawElement[],
    appState: AppState,
    files: BinaryFiles,
  ) => void;
  viewModeEnabled?: boolean;
};

function applyCanvasBackground(api: ExcalidrawImperativeAPI) {
  api.updateScene({
    appState: {
      viewBackgroundColor: mellonCanvasBackground(),
    },
  });
}

function scheduleCanvasBackground(api: ExcalidrawImperativeAPI) {
  applyCanvasBackground(api);
  requestAnimationFrame(() => {
    applyCanvasBackground(api);
  });
}

function CanvasEditorInner({
  content,
  hydratedFiles,
  isDirty,
  onChange,
  viewModeEnabled,
}: CanvasEditorProps) {
  const theme = useAppPrefs((s) => s.theme);
  const initialDataRef = useRef(canvasInitialData(content, theme, hydratedFiles));
  const apiRef = useRef<ExcalidrawImperativeAPI | null>(null);
  const onChangeRef = useRef(onChange);
  const contentKeyRef = useRef(JSON.stringify(content));
  onChangeRef.current = onChange;

  const stableOnChange = useCallback(
    (elements: readonly OrderedExcalidrawElement[], appState: AppState, files: BinaryFiles) => {
      onChangeRef.current(elements, appState, files);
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
    if (isDirty) return;
    const contentKey = JSON.stringify(content);
    if (contentKey === contentKeyRef.current) return;
    contentKeyRef.current = contentKey;

    const api = apiRef.current;
    if (!api) return;

    const parsed = canvasContentFromJson(content);
    api.updateScene({
      elements: parsed.elements as unknown as readonly OrderedExcalidrawElement[],
    });
    scheduleCanvasBackground(api);
  }, [content, isDirty]);

  const handleApi = useCallback((api: ExcalidrawImperativeAPI) => {
    apiRef.current = api;
    requestAnimationFrame(() => {
      if (apiRef.current !== api) return;
      scheduleCanvasBackground(api);
    });
  }, []);

  return (
    <div className="mellon-canvas-editor relative min-h-0 flex-1 [&_.excalidraw]:h-full">
      <Excalidraw
        excalidrawAPI={handleApi}
        initialData={initialDataRef.current}
        onChange={stableOnChange}
        theme={theme}
        UIOptions={MELLON_EXCALIDRAW_UI_OPTIONS}
        aiEnabled={false}
        viewModeEnabled={viewModeEnabled}
      />
    </div>
  );
}

export default memo(CanvasEditorInner);
