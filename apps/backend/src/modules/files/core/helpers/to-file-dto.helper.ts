import type { FileDto, FileWithContentDto, JsonValue } from '@mellon/shared';
import type { File } from '@prisma/client';

export function toFileDto(file: File): FileDto {
  return {
    id: file.id,
    name: file.name,
    type: file.type,
    folderId: file.folderId,
    sortOrder: file.sortOrder,
    contentVersion: file.contentVersion,
    createdAt: file.createdAt.toISOString(),
    updatedAt: file.updatedAt.toISOString(),
  };
}

export function toFileWithContentDto(
  file: File,
  content?: JsonValue,
): FileWithContentDto {
  return {
    ...toFileDto(file),
    content: content ?? (file.content as JsonValue),
  };
}
