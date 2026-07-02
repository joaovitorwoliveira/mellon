import { BadRequestException } from '@nestjs/common';

import type { FileType } from '@mellon/shared';

export const FILE_NAME_HINT = 'File names must end with .md, .txt, .canvas, or .note';

const EXTENSION_TO_TYPE: Record<string, FileType> = {
  '.md': 'MARKDOWN',
  '.txt': 'TEXT',
  '.canvas': 'CANVAS',
  '.note': 'NOTE',
};

function fileTypeFromName(name: string): FileType | null {
  const lower = name.trim().toLowerCase();
  for (const [ext, type] of Object.entries(EXTENSION_TO_TYPE)) {
    if (lower.endsWith(ext)) return type;
  }
  return null;
}

export function requireFileNameWithType(name: string): FileType {
  const type = fileTypeFromName(name);
  if (!type) {
    throw new BadRequestException(FILE_NAME_HINT);
  }
  return type;
}

export function requireMatchingFileType(name: string, type: FileType): FileType {
  const inferred = requireFileNameWithType(name);
  if (inferred !== type) {
    throw new BadRequestException('File type does not match the name extension');
  }
  return inferred;
}
