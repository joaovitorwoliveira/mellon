import { MELLON_FILE_LINK_PATTERN } from '@mellon/shared';

export function hitTestMarkdownFileLink(text: string, offset: number): string | null {
  if (offset < 0 || offset > text.length) return null;

  const pattern = new RegExp(MELLON_FILE_LINK_PATTERN.source, MELLON_FILE_LINK_PATTERN.flags);
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    const start = match.index;
    const end = start + match[0].length;
    if (offset >= start && offset < end) {
      return match[2] ?? null;
    }
  }

  return null;
}
