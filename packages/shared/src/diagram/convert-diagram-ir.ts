import {
  cloneLibraryElements,
  type CloneLibraryElementsOptions,
} from '../canvas-library/clone-library-elements.js';
import { LIBRARY_ITEM_ELEMENTS, type LibraryElement } from '../canvas-library/library-items.js';
import type { LibraryComponentFamily } from '../canvas-library/library-palette.js';
import type { DiagramIr } from './types.js';

export const DIAGRAM_COLUMN_WIDTH = 320;
export const DIAGRAM_ROW_HEIGHT = 260;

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

const LABEL_CHAR_WIDTH_RATIO = 0.6;
const MAX_COMPONENT_LABEL_WIDTH = 240;
const MAX_CONNECTION_LABEL_WIDTH = 200;
const MIN_TEXT_WIDTH = 40;
const DEFAULT_LABEL_FONT_SIZE = 22;
const DEFAULT_CONNECTION_FONT_SIZE = 16;
const DEFAULT_LINE_HEIGHT = 1.25;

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

function estimateLineWidth(line: string, fontSize: number): number {
  return Math.ceil(Math.max(line.length, 1) * fontSize * LABEL_CHAR_WIDTH_RATIO);
}

function wrapText(text: string, fontSize: number, maxWidth: number): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized) return text;
  if (estimateLineWidth(normalized, fontSize) <= maxWidth) return normalized;

  const words = normalized.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (estimateLineWidth(candidate, fontSize) <= maxWidth) {
      current = candidate;
      continue;
    }
    if (current) lines.push(current);
    if (estimateLineWidth(word, fontSize) <= maxWidth) {
      current = word;
      continue;
    }
    let remaining = word;
    const charsPerLine = Math.max(1, Math.floor(maxWidth / (fontSize * LABEL_CHAR_WIDTH_RATIO)));
    while (estimateLineWidth(remaining, fontSize) > maxWidth) {
      lines.push(remaining.slice(0, charsPerLine));
      remaining = remaining.slice(charsPerLine);
    }
    current = remaining;
  }
  if (current) lines.push(current);
  return lines.join('\n');
}

function sizeTextBox(
  text: string,
  fontSize: number,
  lineHeight: number,
): { width: number; height: number } {
  const lines = text.split('\n');
  const width = Math.max(MIN_TEXT_WIDTH, ...lines.map((line) => estimateLineWidth(line, fontSize)));
  const height = Math.ceil(fontSize * lineHeight * lines.length);
  return { width, height };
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
    const fontSize = element.fontSize ?? DEFAULT_LABEL_FONT_SIZE;
    const lineHeight = element.lineHeight ?? DEFAULT_LINE_HEIGHT;
    const wrapped = wrapText(label, fontSize, MAX_COMPONENT_LABEL_WIDTH);
    const { width, height } = sizeTextBox(wrapped, fontSize, lineHeight);
    const centerX = element.x + element.width / 2;
    return {
      ...element,
      text: wrapped,
      originalText: wrapped,
      width,
      height,
      x: centerX - width / 2,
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

  const wrapped = wrapText(label, DEFAULT_CONNECTION_FONT_SIZE, MAX_CONNECTION_LABEL_WIDTH);
  const { width, height } = sizeTextBox(wrapped, DEFAULT_CONNECTION_FONT_SIZE, DEFAULT_LINE_HEIGHT);
  const midX = fromX + dx / 2;
  const midY = fromY + dy / 2;

  const text: LibraryElement = {
    type: 'text',
    id: createId(),
    x: midX - width / 2,
    y: midY - height / 2,
    width,
    height,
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
    fontSize: DEFAULT_CONNECTION_FONT_SIZE,
    fontFamily: 1,
    text: wrapped,
    textAlign: 'center',
    verticalAlign: 'middle',
    originalText: wrapped,
    lineHeight: DEFAULT_LINE_HEIGHT,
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
