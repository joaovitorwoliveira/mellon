import type { AppState, UIOptions } from '@excalidraw/excalidraw/types';

export const MELLON_EXCALIDRAW_UI_OPTIONS: Partial<UIOptions> = {
  canvasActions: {
    loadScene: false,
    saveToActiveFile: false,
    export: false,
    saveAsImage: false,
    toggleTheme: false,
    clearCanvas: false,
    changeViewBackgroundColor: true,
  },
};

function readCssVar(name: string, fallback: string): string {
  if (typeof document === 'undefined') return fallback;
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

export function mellonCanvasDefaults(theme: 'dark' | 'light'): Partial<AppState> {
  return {
    showWelcomeScreen: false,
    viewBackgroundColor: readCssVar('--bg-base', theme === 'dark' ? '#0a0b0d' : '#ffffff'),
    currentItemStrokeColor: readCssVar('--accent', '#6571e3'),
    currentItemBackgroundColor: 'transparent',
  };
}
