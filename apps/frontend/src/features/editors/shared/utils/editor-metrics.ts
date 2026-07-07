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

export const MD_PREVIEW_FONT_OFFSET = 1;
export const ROADMAP_PREVIEW_FONT_SIZE = 15;

export function editorLineHeight(fontSize: number): number {
  return fontSize * LINE_HEIGHT_RATIO;
}

export function markdownPreviewFontSize(editorSize: number): number {
  return editorSize + MD_PREVIEW_FONT_OFFSET;
}

export { LINE_HEIGHT_RATIO };
