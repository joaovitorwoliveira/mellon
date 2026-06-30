import { randomUUID } from 'crypto';

const CONTENT_TYPE_EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/svg+xml': 'svg',
};

export function extensionFromContentType(contentType: string): string {
  const ext = CONTENT_TYPE_EXT[contentType.toLowerCase()];
  if (!ext) {
    throw new Error(`Unsupported content type: ${contentType}`);
  }
  return ext;
}

export function buildAvatarKey(userId: string, contentType: string): string {
  const ext = extensionFromContentType(contentType);
  return `avatars/${userId}/${randomUUID()}.${ext}`;
}

export function buildCanvasAssetKey(
  workspaceId: string,
  mellonFileId: string,
  excalidrawFileId: string,
  contentType: string,
): string {
  const ext = extensionFromContentType(contentType);
  return `workspaces/${workspaceId}/files/${mellonFileId}/${excalidrawFileId}-${randomUUID()}.${ext}`;
}
