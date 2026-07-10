import type { AppState, UIOptions } from '@excalidraw/excalidraw/types';

export const MELLON_EXCALIDRAW_UI_OPTIONS: Partial<UIOptions> = {
  canvasActions: {
    loadScene: false,
    saveToActiveFile: false,
    export: false,
    saveAsImage: false,
    toggleTheme: false,
    clearCanvas: false,
    changeViewBackgroundColor: false,
  },
};

function readCssVar(name: string, fallback: string): string {
  if (typeof document === 'undefined') return fallback;
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

export function mellonCanvasBackground(): string {
  return 'transparent';
}

export function mellonCanvasDefaults(_theme: 'dark' | 'light'): Partial<AppState> {
  return {
    showWelcomeScreen: false,
    viewBackgroundColor: mellonCanvasBackground(),
    currentItemStrokeColor: readCssVar('--accent', '#6571e3'),
    currentItemBackgroundColor: 'transparent',
    activeTool: { type: 'selection', customType: null, lastActiveTool: null, locked: false },
  };
}
