export type CanvasElementLike = {
  id: string;
  version: number;
  versionNonce: number;
  isDeleted?: boolean;
  index?: string | null;
  [key: string]: unknown;
};

export function isCanvasElementLike(value: unknown): value is CanvasElementLike {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === 'string' &&
    typeof record.version === 'number' &&
    typeof record.versionNonce === 'number'
  );
}

export function shouldPreferLocalElement(
  local: CanvasElementLike | undefined,
  remote: CanvasElementLike,
): boolean {
  if (!local) return false;
  if (local.version > remote.version) return true;
  if (local.version === remote.version && local.versionNonce < remote.versionNonce) {
    return true;
  }
  return false;
}

function compareFractionalIndex(a: CanvasElementLike, b: CanvasElementLike): number {
  const aIndex = typeof a.index === 'string' ? a.index : null;
  const bIndex = typeof b.index === 'string' ? b.index : null;
  if (aIndex != null && bIndex != null) {
    if (aIndex < bIndex) return -1;
    if (aIndex > bIndex) return 1;
  } else if (aIndex != null) {
    return -1;
  } else if (bIndex != null) {
    return 1;
  }
  if (a.id < b.id) return -1;
  if (a.id > b.id) return 1;
  return 0;
}

export function orderCanvasElementsByIndex(
  elements: readonly CanvasElementLike[],
): CanvasElementLike[] {
  return [...elements].sort(compareFractionalIndex);
}

export function mergeCanvasElements(
  sessionElements: readonly CanvasElementLike[],
  commitElements: readonly CanvasElementLike[],
): CanvasElementLike[] {
  const sessionMap = new Map(sessionElements.map((el) => [el.id, el]));
  const merged: CanvasElementLike[] = [];
  const added = new Set<string>();

  for (const remote of commitElements) {
    if (added.has(remote.id)) continue;
    const local = sessionMap.get(remote.id);
    if (local && shouldPreferLocalElement(local, remote)) {
      merged.push(local);
    } else {
      merged.push(remote);
    }
    added.add(remote.id);
  }

  for (const local of sessionElements) {
    if (added.has(local.id)) continue;
    merged.push(local);
    added.add(local.id);
  }

  return orderCanvasElementsByIndex(merged);
}

export function pruneDeletedCanvasElements(
  elements: readonly CanvasElementLike[],
): CanvasElementLike[] {
  return elements.filter((el) => !el.isDeleted);
}
