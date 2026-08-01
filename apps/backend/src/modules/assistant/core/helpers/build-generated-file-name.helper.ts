import { nameCollides } from '@mellon/shared';

const MAX_STEM_LENGTH = 80;
const RESERVED_FILE_CHARS = new Set(['\\', '/', ':', '*', '?', '"', '<', '>', '|']);

function replaceUnsafeStemChars(raw: string): string {
  let result = '';
  for (const char of raw) {
    const code = char.codePointAt(0) ?? 0;
    if (code < 32 || RESERVED_FILE_CHARS.has(char)) {
      result += ' ';
      continue;
    }
    result += char;
  }
  return result;
}

export function sanitizeGeneratedFileStem(raw: string, fallback: string): string {
  const cleaned = replaceUnsafeStemChars(raw)
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_STEM_LENGTH)
    .trim();
  return cleaned.length > 0 ? cleaned : fallback;
}

export function extractLeadingMarkdownTitle(markdown: string): string | null {
  const match = markdown.match(/^\s*#\s+(.+?)\s*$/m);
  if (!match) return null;
  const title = match[1].replace(/\s+/g, ' ').trim();
  return title.length > 0 ? title : null;
}

export function uniqueGeneratedFileName(
  stem: string,
  extension: '.md' | '.canvas',
  siblingNames: string[],
  fallbackStem: string,
): string {
  const base = sanitizeGeneratedFileStem(stem, fallbackStem);
  let candidate = `${base}${extension}`;
  let attempt = 2;
  while (nameCollides({ name: candidate, siblingNames })) {
    candidate = `${base} ${attempt}${extension}`;
    attempt += 1;
  }
  return candidate;
}
