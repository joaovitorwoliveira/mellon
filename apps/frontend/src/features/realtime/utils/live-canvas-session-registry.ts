const liveCanvasFileIds = new Set<string>();

export const liveCanvasSessionRegistry = {
  register(fileId: string): () => void {
    liveCanvasFileIds.add(fileId);
    return () => {
      liveCanvasFileIds.delete(fileId);
    };
  },
  has(fileId: string): boolean {
    return liveCanvasFileIds.has(fileId);
  },
};
