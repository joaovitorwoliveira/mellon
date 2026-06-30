import type { AppState, BinaryFiles } from '@excalidraw/excalidraw/types';
import type { OrderedExcalidrawElement } from '@excalidraw/excalidraw/element/types';
import type { CanvasContent, JsonValue } from '@mellon/shared';

import { mellonCanvasDefaults } from './canvas-excalidraw-config';

const EMPTY_CANVAS: CanvasContent = { elements: [], appState: {}, files: {} };

export function canvasContentFromJson(content: JsonValue): CanvasContent {
  if (!content || typeof content !== 'object' || Array.isArray(content)) {
    return { ...EMPTY_CANVAS };
  }

  const record = content as Record<string, unknown>;
  return {
    elements: Array.isArray(record.elements) ? (record.elements as JsonValue[]) : [],
    appState:
      record.appState && typeof record.appState === 'object' && !Array.isArray(record.appState)
        ? (record.appState as JsonValue)
        : {},
    files:
      record.files && typeof record.files === 'object' && !Array.isArray(record.files)
        ? (record.files as JsonValue)
        : {},
  };
}

export function canvasInitialData(content: JsonValue, theme: 'dark' | 'light') {
  const { elements, appState, files } = canvasContentFromJson(content);
  const saved = appState as Partial<AppState>;
  const defaults = mellonCanvasDefaults(theme);

  return {
    elements: elements as unknown as readonly OrderedExcalidrawElement[],
    appState: {
      ...saved,
      ...defaults,
      showWelcomeScreen: false,
      theme,
      viewBackgroundColor: defaults.viewBackgroundColor,
    },
    files: files as BinaryFiles,
  };
}

export function canvasDirtyKey(
  elements: readonly OrderedExcalidrawElement[],
  files: BinaryFiles,
): string {
  return JSON.stringify({ elements, files });
}

export function cleanAppState(appState: AppState): JsonValue {
  const {
    collaborators: _collaborators,
    fileHandle: _fileHandle,
    followedBy: _followedBy,
    viewBackgroundColor: _viewBackgroundColor,
    theme: _theme,
    ...rest
  } = appState;
  return JSON.parse(JSON.stringify(rest)) as JsonValue;
}

export function canvasContentPayload(
  elements: readonly OrderedExcalidrawElement[],
  appState: AppState,
  files: BinaryFiles,
): JsonValue {
  return {
    elements: elements as unknown as JsonValue[],
    appState: cleanAppState(appState),
    files: files as unknown as JsonValue,
  };
}
