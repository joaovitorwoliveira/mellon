import type { TranslationKey } from '@/common/i18n';
import type { FileKind } from '@/features/explorer/types/tree.types';

const DEFAULT_FILE_NAME_KEYS: Record<FileKind, TranslationKey> = {
  md: 'explorer.defaultFileNames.md',
  txt: 'explorer.defaultFileNames.txt',
  canvas: 'explorer.defaultFileNames.canvas',
  note: 'explorer.defaultFileNames.note',
};

export function defaultNodeNameKey(kind: FileKind | 'folder'): TranslationKey {
  if (kind === 'folder') return 'explorer.tree.defaultFolderName';
  return DEFAULT_FILE_NAME_KEYS[kind];
}
