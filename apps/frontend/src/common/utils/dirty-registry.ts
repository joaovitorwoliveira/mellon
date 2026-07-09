type DirtyCheck = () => boolean;
type TrivialCheck = () => boolean;

const dirtyChecks = new Map<string, DirtyCheck>();
const trivialChecks = new Map<string, TrivialCheck>();

export const dirtyRegistry = {
  register(fileId: string, isDirty: DirtyCheck, isTrivial?: TrivialCheck): () => void {
    dirtyChecks.set(fileId, isDirty);
    if (isTrivial) trivialChecks.set(fileId, isTrivial);
    return () => {
      if (dirtyChecks.get(fileId) === isDirty) dirtyChecks.delete(fileId);
      if (isTrivial && trivialChecks.get(fileId) === isTrivial) trivialChecks.delete(fileId);
    };
  },
  isDirty(fileId: string): boolean {
    return dirtyChecks.get(fileId)?.() ?? false;
  },
  shouldHoldRemote(fileId: string): boolean {
    if (!(dirtyChecks.get(fileId)?.() ?? false)) return false;
    if (trivialChecks.get(fileId)?.() ?? false) return false;
    return true;
  },
};
