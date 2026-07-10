import { CaptureUpdateAction, getCommonBounds } from '@excalidraw/excalidraw';
import type { OrderedExcalidrawElement } from '@excalidraw/excalidraw/element/types';
import type { ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types';

import type { LibraryElement } from '../data/library-items';
import { cloneLibraryElements } from './clone-library-elements';

export function insertAtViewportCenter(
  api: ExcalidrawImperativeAPI,
  sourceElements: readonly LibraryElement[],
): void {
  const clone = cloneLibraryElements(sourceElements);

  const appState = api.getAppState();
  const targetX = appState.width / 2 / appState.zoom.value - appState.scrollX;
  const targetY = appState.height / 2 / appState.zoom.value - appState.scrollY;

  const [minX, minY, maxX, maxY] = getCommonBounds(
    clone as unknown as readonly OrderedExcalidrawElement[],
  );
  const offsetX = targetX - (minX + maxX) / 2;
  const offsetY = targetY - (minY + maxY) / 2;

  const positioned = clone.map((element) => ({
    ...element,
    x: element.x + offsetX,
    y: element.y + offsetY,
  }));

  const selectedElementIds: Record<string, true> = {};
  for (const element of positioned) {
    if (element.containerId) continue;
    selectedElementIds[element.id] = true;
  }

  api.updateScene({
    elements: [
      ...api.getSceneElements(),
      ...positioned,
    ] as unknown as readonly OrderedExcalidrawElement[],
    appState: { selectedElementIds },
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  });
}
