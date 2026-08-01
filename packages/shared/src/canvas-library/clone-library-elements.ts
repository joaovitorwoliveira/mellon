import type { LibraryElement } from './library-items.js';

export type CloneLibraryElementsOptions = {
  createId?: () => string;
  createSeed?: () => number;
};

function defaultSeed(): number {
  return Math.floor(Math.random() * 2 ** 31);
}

export function cloneLibraryElements(
  elements: readonly LibraryElement[],
  options: CloneLibraryElementsOptions = {},
): LibraryElement[] {
  const createId = options.createId ?? (() => crypto.randomUUID());
  const createSeed = options.createSeed ?? defaultSeed;
  const elementIdMap = new Map<string, string>();
  const groupIdMap = new Map<string, string>();

  for (const element of elements) {
    elementIdMap.set(element.id, createId());
    for (const groupId of element.groupIds) {
      if (!groupIdMap.has(groupId)) groupIdMap.set(groupId, createId());
    }
  }

  return elements.map((element) => {
    const id = elementIdMap.get(element.id);
    if (!id) throw new Error(`Missing id mapping for library element ${element.id}`);

    return {
      ...element,
      id,
      seed: createSeed(),
      version: 1,
      versionNonce: createSeed(),
      groupIds: element.groupIds.map((groupId) => groupIdMap.get(groupId) ?? groupId),
      containerId: element.containerId ? (elementIdMap.get(element.containerId) ?? null) : null,
      boundElements: element.boundElements
        ? element.boundElements.map((bound) => ({
            ...bound,
            id: elementIdMap.get(bound.id) ?? bound.id,
          }))
        : null,
      frameId: element.frameId ? (elementIdMap.get(element.frameId) ?? null) : null,
    };
  });
}
