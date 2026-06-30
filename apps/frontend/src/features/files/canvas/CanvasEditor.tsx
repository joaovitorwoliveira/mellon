import { useRef } from 'react';
import { Excalidraw } from '@excalidraw/excalidraw';
import type { AppState, BinaryFiles } from '@excalidraw/excalidraw/types';
import type { OrderedExcalidrawElement } from '@excalidraw/excalidraw/element/types';
import type { JsonValue } from '@mellon/shared';
import '@excalidraw/excalidraw/index.css';
import './canvas-excalidraw.css';

import { useWorkspace } from '@/features/shell/store/workspace.store';

import { MELLON_EXCALIDRAW_UI_OPTIONS } from '../utils/canvas-excalidraw-config';
import { canvasInitialData } from '../utils/canvas-content';

if (typeof window !== 'undefined') {
  (window as Window & { EXCALIDRAW_ASSET_PATH?: string }).EXCALIDRAW_ASSET_PATH = '/';
}

type CanvasEditorProps = {
  fileId: string;
  content: JsonValue;
  onChange: (
    elements: readonly OrderedExcalidrawElement[],
    appState: AppState,
    files: BinaryFiles,
  ) => void;
};

export default function CanvasEditor({ content, onChange }: CanvasEditorProps) {
  const theme = useWorkspace((s) => s.theme);
  const initialDataRef = useRef(canvasInitialData(content, theme));

  return (
    <div className="mellon-canvas-editor relative min-h-0 flex-1 [&_.excalidraw]:h-full">
      <Excalidraw
        initialData={initialDataRef.current}
        onChange={onChange}
        theme={theme}
        UIOptions={MELLON_EXCALIDRAW_UI_OPTIONS}
        aiEnabled={false}
      />
    </div>
  );
}
