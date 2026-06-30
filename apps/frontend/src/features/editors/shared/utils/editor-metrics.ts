export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function countLines(text: string): number {
  if (!text) return 1;
  return text.split('\n').length;
}

const LINE_HEIGHT_RATIO = 1.85;

export function editorLineHeight(fontSize: number): number {
  return fontSize * LINE_HEIGHT_RATIO;
}

export { LINE_HEIGHT_RATIO };
