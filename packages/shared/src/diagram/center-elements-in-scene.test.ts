import { describe, expect, it } from 'vitest';

import { LIBRARY_ITEM_ELEMENTS } from '../canvas-library/library-items.js';
import {
  canvasContentFromDiagramElements,
  centerElementsInScene,
} from './center-elements-in-scene.js';

describe('centerElementsInScene', () => {
  it('centers a single component around the scene origin', () => {
    const source = LIBRARY_ITEM_ELEMENTS.service.map((element) => ({
      ...element,
      x: element.x + 400,
      y: element.y + 200,
    }));

    const centered = centerElementsInScene(source);
    const minX = Math.min(...centered.map((element) => element.x));
    const maxX = Math.max(...centered.map((element) => element.x + element.width));
    const minY = Math.min(...centered.map((element) => element.y));
    const maxY = Math.max(...centered.map((element) => element.y + element.height));

    expect((minX + maxX) / 2).toBeCloseTo(0, 5);
    expect((minY + maxY) / 2).toBeCloseTo(0, 5);
  });

  it('returns an empty list unchanged', () => {
    expect(centerElementsInScene([])).toEqual([]);
  });
});

describe('canvasContentFromDiagramElements', () => {
  it('builds canvas content with centered elements, selection, and empty files', () => {
    const content = canvasContentFromDiagramElements(LIBRARY_ITEM_ELEMENTS.actor);
    const selectedElementIds: Record<string, true> = {};
    for (const element of LIBRARY_ITEM_ELEMENTS.actor) {
      if (element.containerId) continue;
      selectedElementIds[element.id] = true;
    }

    expect(content.appState).toEqual({ selectedElementIds });
    expect(content.files).toEqual({});
    expect(content.elements.length).toBe(LIBRARY_ITEM_ELEMENTS.actor.length);
  });
});
