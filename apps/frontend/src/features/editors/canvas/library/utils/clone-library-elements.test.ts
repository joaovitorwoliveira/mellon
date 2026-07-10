import { describe, expect, it } from 'vitest';

import type { LibraryElement } from '../data/library-items';
import { LIBRARY_ITEM_ELEMENTS } from '../data/library-items';
import { cloneLibraryElements } from './clone-library-elements';

function makeContainerBoundFixture(): LibraryElement[] {
  const base = {
    width: 10,
    height: 10,
    strokeColor: '#000000',
    backgroundColor: 'transparent',
    fillStyle: 'solid' as const,
    strokeWidth: 1,
    strokeStyle: 'solid' as const,
    roughness: 1,
    opacity: 100,
    angle: 0,
    seed: 1,
    version: 1,
    versionNonce: 1,
    isDeleted: false,
    frameId: null,
    updated: 1,
    link: null,
    locked: false,
  };

  const shape: LibraryElement = {
    ...base,
    type: 'rectangle',
    id: 'fixture-shape',
    x: 0,
    y: 0,
    groupIds: ['fixture-group'],
    roundness: null,
    boundElements: [{ id: 'fixture-text', type: 'text' }],
    containerId: null,
  };

  const text: LibraryElement = {
    ...base,
    type: 'text',
    id: 'fixture-text',
    x: 0,
    y: 0,
    groupIds: ['fixture-group'],
    roundness: null,
    boundElements: null,
    containerId: 'fixture-shape',
    text: 'Fixture',
  };

  return [shape, text];
}

describe('cloneLibraryElements', () => {
  it('assigns fresh ids and one fresh shared groupId per item', () => {
    const source = LIBRARY_ITEM_ELEMENTS.database;
    const clone = cloneLibraryElements(source);

    expect(clone).toHaveLength(source.length);
    clone.forEach((element, i) => {
      expect(element.id).not.toBe(source[i]?.id);
    });

    const groupIds = new Set(clone.flatMap((el) => el.groupIds));
    expect(groupIds.size).toBe(1);
    expect(groupIds.has(source[0]?.groupIds[0] as string)).toBe(false);
  });

  it('remaps containerId and boundElements to the cloned ids, not the source ids', () => {
    const clone = cloneLibraryElements(makeContainerBoundFixture());
    const shape = clone.find((el) => el.type === 'rectangle');
    const text = clone.find((el) => el.type === 'text');
    if (!shape || !text) throw new Error('expected a shape and a text element');

    expect(shape.id).not.toBe('fixture-shape');
    expect(text.id).not.toBe('fixture-text');
    expect(text.containerId).toBe(shape.id);
    expect(shape.boundElements).toEqual([{ id: text.id, type: 'text' }]);
  });

  it('gives every clone fresh version/versionNonce/seed values', () => {
    const clone = cloneLibraryElements(LIBRARY_ITEM_ELEMENTS.cache);
    for (const element of clone) {
      expect(element.version).toBe(1);
      expect(Number.isInteger(element.versionNonce)).toBe(true);
      expect(Number.isInteger(element.seed)).toBe(true);
    }
  });

  it('produces non-colliding ids and groupIds across repeated inserts of the same item', () => {
    const first = cloneLibraryElements(LIBRARY_ITEM_ELEMENTS.service);
    const second = cloneLibraryElements(LIBRARY_ITEM_ELEMENTS.service);

    const firstIds = new Set(first.map((el) => el.id));
    const secondIds = new Set(second.map((el) => el.id));
    for (const id of secondIds) {
      expect(firstIds.has(id)).toBe(false);
    }

    const firstGroupId = first[0]?.groupIds[0];
    const secondGroupId = second[0]?.groupIds[0];
    expect(firstGroupId).toBeDefined();
    expect(firstGroupId).not.toBe(secondGroupId);
  });
});
