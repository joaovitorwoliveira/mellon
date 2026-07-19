import type { LibraryElement } from '../canvas-library/library-items.js';
import type { JsonValue } from '../common/types.js';
import type { CanvasContent } from '../files/types.js';

function boundsOf(elements: readonly LibraryElement[]): {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
} {
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;

  for (const element of elements) {
    minX = Math.min(minX, element.x);
    minY = Math.min(minY, element.y);
    maxX = Math.max(maxX, element.x + element.width);
    maxY = Math.max(maxY, element.y + element.height);
  }

  return { minX, minY, maxX, maxY };
}

export function centerElementsInScene(elements: readonly LibraryElement[]): LibraryElement[] {
  if (elements.length === 0) return [];

  const { minX, minY, maxX, maxY } = boundsOf(elements);
  const offsetX = -((minX + maxX) / 2);
  const offsetY = -((minY + maxY) / 2);

  return elements.map((element) => ({
    ...element,
    x: element.x + offsetX,
    y: element.y + offsetY,
  }));
}

export function canvasContentFromDiagramElements(
  elements: readonly LibraryElement[],
): CanvasContent {
  return {
    elements: centerElementsInScene(elements) as unknown as JsonValue[],
    appState: {},
    files: {},
  };
}
