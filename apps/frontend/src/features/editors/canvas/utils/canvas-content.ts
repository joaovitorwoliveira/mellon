import type { OrderedExcalidrawElement } from '@excalidraw/excalidraw/element/types';
import type { AppState, BinaryFileData, BinaryFiles } from '@excalidraw/excalidraw/types';

import type { CanvasContent, CanvasFileRef, CanvasFileRefWithUrl, JsonValue } from '@mellon/shared';

import { mellonCanvasDefaults } from './canvas-excalidraw-config';

const EMPTY_CANVAS: CanvasContent = { elements: [], appState: {}, files: {} };

function isCanvasFileRef(value: unknown): value is CanvasFileRef {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === 'string' &&
    typeof record.mimeType === 'string' &&
    typeof record.key === 'string'
  );
}

function isCanvasFileRefWithUrl(value: unknown): value is CanvasFileRefWithUrl {
  if (!isCanvasFileRef(value)) return false;
  const record = value as CanvasFileRefWithUrl;
  return typeof record.url === 'string';
}

export function canvasContentFromJson(content: JsonValue): CanvasContent {
  if (!content || typeof content !== 'object' || Array.isArray(content)) {
    return { ...EMPTY_CANVAS };
  }

  const record = content as Record<string, unknown>;
  const rawFiles =
    record.files && typeof record.files === 'object' && !Array.isArray(record.files)
      ? (record.files as Record<string, unknown>)
      : {};

  const files: Record<string, CanvasFileRef> = {};
  for (const [id, ref] of Object.entries(rawFiles)) {
    if (isCanvasFileRef(ref)) {
      files[id] = { id: ref.id ?? id, mimeType: ref.mimeType, key: ref.key };
    }
  }

  return {
    elements: Array.isArray(record.elements) ? (record.elements as JsonValue[]) : [],
    appState:
      record.appState && typeof record.appState === 'object' && !Array.isArray(record.appState)
        ? (record.appState as JsonValue)
        : {},
    files,
  };
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Could not read image'));
    };
    reader.onerror = () => reject(reader.error ?? new Error('Could not read image'));
    reader.readAsDataURL(blob);
  });
}

export async function hydrateCanvasFiles(
  files: Record<string, CanvasFileRefWithUrl>,
): Promise<BinaryFiles> {
  const entries = await Promise.all(
    Object.entries(files).map(async ([id, ref]) => {
      const response = await fetch(ref.url);
      if (!response.ok) {
        throw new Error('Failed to load canvas image');
      }
      const blob = await response.blob();
      const dataURL = await blobToDataUrl(blob);
      const fileData = {
        id,
        mimeType: ref.mimeType,
        dataURL,
        created: Date.now(),
      } as BinaryFileData;
      return [id, fileData] as const;
    }),
  );

  return Object.fromEntries(entries);
}

export function canvasInitialData(
  content: JsonValue,
  theme: 'dark' | 'light',
  hydratedFiles: BinaryFiles = {},
) {
  const { elements, appState } = canvasContentFromJson(content);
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
    files: hydratedFiles,
  };
}

export function canvasDirtyKey(
  elements: readonly OrderedExcalidrawElement[],
  fileRefs: Record<string, CanvasFileRef>,
): string {
  return JSON.stringify({ elements, files: fileRefs });
}

export function cleanAppState(appState: AppState): JsonValue {
  const {
    collaborators: _collaborators,
    fileHandle: _fileHandle,
    followedBy: _followedBy,
    viewBackgroundColor: _viewBackgroundColor,
    theme: _theme,
    croppingElementId: _croppingElementId,
    scrollX: _scrollX,
    scrollY: _scrollY,
    zoom: _zoom,
    selectedElementIds: _selectedElementIds,
    selectedGroupIds: _selectedGroupIds,
    editingGroupId: _editingGroupId,
    activeTool: _activeTool,
    ...rest
  } = appState;
  return JSON.parse(JSON.stringify(rest)) as JsonValue;
}

export function canvasContentPayload(
  elements: readonly OrderedExcalidrawElement[],
  appState: AppState,
  fileRefs: Record<string, CanvasFileRef>,
): JsonValue {
  return {
    elements: elements as unknown as JsonValue[],
    appState: cleanAppState(appState),
    files: fileRefs,
  };
}

export function extractHydratedCanvasFiles(
  content: JsonValue,
): Record<string, CanvasFileRefWithUrl> {
  if (!content || typeof content !== 'object' || Array.isArray(content)) {
    return {};
  }
  const record = content as Record<string, unknown>;
  if (!record.files || typeof record.files !== 'object' || Array.isArray(record.files)) {
    return {};
  }

  const rawFiles = record.files as Record<string, unknown>;
  const result: Record<string, CanvasFileRefWithUrl> = {};
  for (const [id, ref] of Object.entries(rawFiles)) {
    if (isCanvasFileRefWithUrl(ref)) {
      result[id] = ref;
    }
  }
  return result;
}

export function canvasPersistedSnapshotKey(content: JsonValue): string {
  const { elements, appState, files } = canvasContentFromJson(content);
  return JSON.stringify({ elements, appState, files });
}

export function seedUploadRefsFromContent(content: JsonValue): Record<string, CanvasFileRef> {
  return canvasContentFromJson(content).files;
}
