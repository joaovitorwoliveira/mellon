import {
  cloneLibraryElements,
  type CloneLibraryElementsOptions,
} from '../canvas-library/clone-library-elements.js';
import { LIBRARY_ITEM_ELEMENTS, type LibraryElement } from '../canvas-library/library-items.js';
import type { LibraryComponentFamily } from '../canvas-library/library-palette.js';
import type { DiagramIr } from './types.js';

export const DIAGRAM_COLUMN_WIDTH = 280;
export const DIAGRAM_ROW_HEIGHT = 220;

export const LIBRARY_DEFAULT_LABELS: Record<LibraryComponentFamily, string> = {
  database: 'Relational DB',
  documentDb: 'Document DB',
  cache: 'Cache',
  queue: 'Message Q',
  loadBalancer: 'Load\nBalancer',
  objectStorage: 'Object Storage',
  dns: 'DNS',
  cdn: 'CDN',
  authIam: 'Auth',
  external: 'cloud',
  service: 'Service',
  actor: 'User',
  start: 'Start',
  end: 'End',
  step: 'Step',
  decision: 'Decision',
  input: 'Input',
  output: 'Output',
  wait: 'Wait',
  subprocess: 'Subprocess',
  note: 'Note',
  success: 'Success',
  failure: 'Failure',
  merge: 'Merge',
};

export type ConvertDiagramIrOptions = CloneLibraryElementsOptions;

type ComponentPlacement = {
  irId: string;
  elements: LibraryElement[];
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
};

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

function offsetElements(
  elements: LibraryElement[],
  offsetX: number,
  offsetY: number,
): LibraryElement[] {
  return elements.map((element) => ({
    ...element,
    x: element.x + offsetX,
    y: element.y + offsetY,
  }));
}

function applyLabel(
  elements: LibraryElement[],
  family: LibraryComponentFamily,
  label: string,
): LibraryElement[] {
  const defaultLabel = LIBRARY_DEFAULT_LABELS[family];
  let replaced = false;
  return elements.map((element) => {
    if (element.type !== 'text' || element.text !== defaultLabel || replaced) {
      return element;
    }
    replaced = true;
    return {
      ...element,
      text: label,
      originalText: label,
    };
  });
}

function createArrow(
  from: ComponentPlacement,
  to: ComponentPlacement,
  options: ConvertDiagramIrOptions,
  label?: string,
): LibraryElement[] {
  const createId = options.createId ?? (() => crypto.randomUUID());
  const createSeed = options.createSeed ?? (() => Math.floor(Math.random() * 2 ** 31));

  const fromX = (from.minX + from.maxX) / 2;
  const fromY = (from.minY + from.maxY) / 2;
  const toX = (to.minX + to.maxX) / 2;
  const toY = (to.minY + to.maxY) / 2;
  const dx = toX - fromX;
  const dy = toY - fromY;

  const arrow: LibraryElement = {
    type: 'arrow',
    id: createId(),
    x: fromX,
    y: fromY,
    width: Math.abs(dx),
    height: Math.abs(dy),
    strokeColor: '#495057',
    backgroundColor: 'transparent',
    fillStyle: 'solid',
    strokeWidth: 2,
    strokeStyle: 'solid',
    roughness: 1,
    opacity: 100,
    angle: 0,
    seed: createSeed(),
    version: 1,
    versionNonce: createSeed(),
    isDeleted: false,
    groupIds: [],
    frameId: null,
    roundness: { type: 2 },
    boundElements: null,
    updated: 1,
    link: null,
    locked: false,
    containerId: null,
    points: [
      [0, 0],
      [dx, dy],
    ],
    lastCommittedPoint: null,
    startBinding: null,
    endBinding: null,
    startArrowhead: null,
    endArrowhead: 'arrow',
  };

  if (!label) {
    return [arrow];
  }

  const text: LibraryElement = {
    type: 'text',
    id: createId(),
    x: fromX + dx / 2 - 20,
    y: fromY + dy / 2 - 12,
    width: 80,
    height: 24,
    strokeColor: '#495057',
    backgroundColor: 'transparent',
    fillStyle: 'solid',
    strokeWidth: 1,
    strokeStyle: 'solid',
    roughness: 1,
    opacity: 100,
    angle: 0,
    seed: createSeed(),
    version: 1,
    versionNonce: createSeed(),
    isDeleted: false,
    groupIds: [],
    frameId: null,
    roundness: null,
    boundElements: null,
    updated: 1,
    link: null,
    locked: false,
    containerId: null,
    fontSize: 16,
    fontFamily: 1,
    text: label,
    textAlign: 'center',
    verticalAlign: 'middle',
    originalText: label,
    lineHeight: 1.25,
  };

  return [arrow, text];
}

export function convertDiagramIrToElements(
  ir: DiagramIr,
  options: ConvertDiagramIrOptions = {},
): LibraryElement[] {
  const layoutById = new Map(ir.layout.map((hint) => [hint.id, hint]));
  const placements = new Map<string, ComponentPlacement>();
  const elements: LibraryElement[] = [];

  for (const component of ir.components) {
    const hint = layoutById.get(component.id);
    if (!hint) {
      throw new Error(`Missing layout for component "${component.id}"`);
    }

    const source = LIBRARY_ITEM_ELEMENTS[component.component];
    const cloned = applyLabel(
      cloneLibraryElements(source, options),
      component.component,
      component.label,
    );
    const bounds = boundsOf(cloned);
    const targetX = hint.column * DIAGRAM_COLUMN_WIDTH;
    const targetY = hint.row * DIAGRAM_ROW_HEIGHT;
    const positioned = offsetElements(cloned, targetX - bounds.minX, targetY - bounds.minY);
    const placedBounds = boundsOf(positioned);

    placements.set(component.id, {
      irId: component.id,
      elements: positioned,
      ...placedBounds,
    });
    elements.push(...positioned);
  }

  for (const connection of ir.connections) {
    const from = placements.get(connection.from);
    const to = placements.get(connection.to);
    if (!from || !to) {
      throw new Error(
        `Cannot draw connection from "${connection.from}" to "${connection.to}" — placement missing.`,
      );
    }
    elements.push(...createArrow(from, to, options, connection.label));
  }

  return elements;
}
