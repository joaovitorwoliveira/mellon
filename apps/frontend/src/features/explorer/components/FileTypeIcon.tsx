import {
  CanvasIcon,
  FileMdIcon,
  FileTxtIcon,
  FolderIcon,
  NoteIcon,
} from '@/common/components/icons';

import type { NodeKind } from '../types/tree.types';

export function FileTypeIcon({
  type,
  size = 15,
  className,
}: {
  type: NodeKind;
  size?: number;
  className?: string;
}) {
  switch (type) {
    case 'folder':
      return <FolderIcon size={size} className={className} />;
    case 'md':
      return <FileMdIcon size={size} className={className} />;
    case 'txt':
      return <FileTxtIcon size={size} className={className} />;
    case 'canvas':
      return <CanvasIcon size={size} className={className} />;
    case 'note':
      return <NoteIcon size={size} className={className} />;
  }
}
