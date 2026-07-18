type DraftEntry = {
  value: string;
  savedValue: string;
};

const drafts = new Map<string, DraftEntry>();

export const editorDraftCache = {
  get(fileId: string): DraftEntry | undefined {
    return drafts.get(fileId);
  },
  set(fileId: string, value: string, savedValue: string) {
    if (value === savedValue) {
      drafts.delete(fileId);
      return;
    }
    drafts.set(fileId, { value, savedValue });
  },
  clear(fileId: string) {
    drafts.delete(fileId);
  },
};
