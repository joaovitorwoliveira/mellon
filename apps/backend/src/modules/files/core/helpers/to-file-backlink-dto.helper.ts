import type { FileBacklinkDto } from '@mellon/shared';

import type { FileListRecord } from '../../types';

export function toFileBacklinkDto(file: FileListRecord): FileBacklinkDto {
  return {
    id: file.id,
    name: file.name,
    type: file.type,
    folderId: file.folderId,
  };
}
