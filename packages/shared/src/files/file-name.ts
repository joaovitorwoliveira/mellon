import { ALLOWED_FILE_EXTENSIONS } from './constants.js';
import type { FileType } from './types.js';

const EXTENSION_TO_TYPE: Record<(typeof ALLOWED_FILE_EXTENSIONS)[number], FileType> = {
  '.md': 'MARKDOWN',
  '.txt': 'TEXT',
  '.canvas': 'CANVAS',
  '.note': 'NOTE',
};

const TYPE_TO_EXTENSION: Record<FileType, (typeof ALLOWED_FILE_EXTENSIONS)[number]> = {
  MARKDOWN: '.md',
  TEXT: '.txt',
  CANVAS: '.canvas',
  NOTE: '.note',
};

export function fileTypeFromName(name: string): FileType | null {
  const lower = name.trim().toLowerCase();
  for (const ext of ALLOWED_FILE_EXTENSIONS) {
    if (lower.endsWith(ext)) return EXTENSION_TO_TYPE[ext];
  }
  return null;
}

export function isAllowedFileName(name: string): boolean {
  return fileTypeFromName(name) !== null;
}

export function defaultFileNameForType(type: FileType): string {
  return `Untitled${TYPE_TO_EXTENSION[type]}`;
}

export function splitFileName(name: string): { stem: string; extension: string } | null {
  const trimmed = name.trim();
  const lower = trimmed.toLowerCase();
  for (const ext of ALLOWED_FILE_EXTENSIONS) {
    if (lower.endsWith(ext)) {
      return {
        stem: trimmed.slice(0, trimmed.length - ext.length),
        extension: trimmed.slice(trimmed.length - ext.length),
      };
    }
  }
  return null;
}

export function fileNameStemEnd(name: string): number {
  const split = splitFileName(name);
  return split ? split.stem.length : name.length;
}

export function defaultFileNameForKind(kind: 'md' | 'txt' | 'canvas' | 'note'): string {
  switch (kind) {
    case 'md':
      return defaultFileNameForType('MARKDOWN');
    case 'txt':
      return defaultFileNameForType('TEXT');
    case 'canvas':
      return defaultFileNameForType('CANVAS');
    case 'note':
      return defaultFileNameForType('NOTE');
  }
}
