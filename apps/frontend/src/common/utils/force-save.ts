type SaveHandler = () => void;

let handler: SaveHandler | null = null;

export const forceSaveRegistry = {
  register(fn: SaveHandler): () => void {
    handler = fn;
    return () => {
      if (handler === fn) handler = null;
    };
  },
  trigger(): void {
    handler?.();
  },
};
