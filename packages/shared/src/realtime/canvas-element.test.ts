import { describe, expect, it } from 'vitest';

import {
  mergeCanvasElements,
  pruneDeletedCanvasElements,
  shouldPreferLocalElement,
  type CanvasElementLike,
} from './canvas-element.js';

function el(
  id: string,
  version: number,
  versionNonce: number,
  extras: Partial<CanvasElementLike> = {},
): CanvasElementLike {
  return { id, version, versionNonce, isDeleted: false, index: id, ...extras };
}

describe('shouldPreferLocalElement', () => {
  it('prefers higher local version', () => {
    expect(shouldPreferLocalElement(el('a', 3, 1), el('a', 2, 9))).toBe(true);
  });

  it('prefers lower versionNonce on equal version', () => {
    expect(shouldPreferLocalElement(el('a', 2, 1), el('a', 2, 9))).toBe(true);
    expect(shouldPreferLocalElement(el('a', 2, 9), el('a', 2, 1))).toBe(false);
  });

  it('prefers remote when remote is newer', () => {
    expect(shouldPreferLocalElement(el('a', 1, 1), el('a', 2, 1))).toBe(false);
  });
});

describe('mergeCanvasElements', () => {
  it('upserts by id using version rules', () => {
    const session = [el('a', 1, 1, { index: 'a0' }), el('b', 1, 1, { index: 'a1' })];
    const commit = [el('a', 2, 1, { index: 'a0' }), el('c', 1, 1, { index: 'a2' })];
    const merged = mergeCanvasElements(session, commit);
    expect(merged.map((e) => e.id)).toEqual(['a', 'b', 'c']);
    expect(merged.find((e) => e.id === 'a')?.version).toBe(2);
  });

  it('keeps session element when it wins the version race', () => {
    const session = [el('a', 5, 1)];
    const commit = [el('a', 4, 1)];
    const merged = mergeCanvasElements(session, commit);
    expect(merged[0]?.version).toBe(5);
  });

  it('keeps tombstones while live', () => {
    const session = [el('a', 1, 1)];
    const commit = [el('a', 2, 1, { isDeleted: true })];
    const merged = mergeCanvasElements(session, commit);
    expect(merged[0]?.isDeleted).toBe(true);
  });

  it('orders by fractional index', () => {
    const session = [el('b', 1, 1, { index: 'b' })];
    const commit = [el('a', 1, 1, { index: 'a' }), el('c', 1, 1, { index: 'c' })];
    expect(mergeCanvasElements(session, commit).map((e) => e.id)).toEqual(['a', 'b', 'c']);
  });
});

describe('pruneDeletedCanvasElements', () => {
  it('drops deleted elements', () => {
    const elements = [el('a', 1, 1), el('b', 2, 1, { isDeleted: true })];
    expect(pruneDeletedCanvasElements(elements).map((e) => e.id)).toEqual(['a']);
  });
});
