import { BadRequestException } from '@nestjs/common';
import type { UploadScope } from '../../types';

export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
export const CANVAS_FILE_MAX_BYTES = 10 * 1024 * 1024;

const AVATAR_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
]);

const CANVAS_MIMES = new Set([...AVATAR_MIMES, 'image/gif', 'image/svg+xml']);

export function allowedMimesForScope(scope: UploadScope): Set<string> {
  return scope === 'AVATAR' ? AVATAR_MIMES : CANVAS_MIMES;
}

export function maxBytesForScope(scope: UploadScope): number {
  return scope === 'AVATAR' ? AVATAR_MAX_BYTES : CANVAS_FILE_MAX_BYTES;
}

export function validateUpload(
  scope: UploadScope,
  contentType: string,
  contentLength: number,
): void {
  const normalizedType = contentType.toLowerCase();
  const allowed = allowedMimesForScope(scope);
  if (!allowed.has(normalizedType)) {
    throw new BadRequestException('Unsupported content type');
  }
  const maxBytes = maxBytesForScope(scope);
  if (
    !Number.isFinite(contentLength) ||
    contentLength <= 0 ||
    contentLength > maxBytes
  ) {
    throw new BadRequestException('File size is out of bounds');
  }
}

export function validateObjectHead(
  scope: UploadScope,
  contentType: string,
  contentLength: number,
): void {
  validateUpload(scope, contentType, contentLength);
}
