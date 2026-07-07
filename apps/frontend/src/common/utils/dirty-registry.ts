type DirtyCheck = () => boolean;

const registry = new Map<string, DirtyCheck>();

export const dirtyRegistry = {
  register(fileId: string, isDirty: DirtyCheck): () => void {
    registry.set(fileId, isDirty);
    return () => {
      if (registry.get(fileId) === isDirty) registry.delete(fileId);
    };
  },
  isDirty(fileId: string): boolean {
    return registry.get(fileId)?.() ?? false;
  },
};
