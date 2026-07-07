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

export const CANVAS_ASSET_PREFIX = 'workspaces/';

export function buildFileAssetKey(
  workspaceId: string,
  mellonFileId: string,
  assetId: string,
  contentType: string,
): string {
  const ext = extensionFromContentType(contentType);
  return `${CANVAS_ASSET_PREFIX}${workspaceId}/files/${mellonFileId}/${assetId}-${randomUUID()}.${ext}`;
}

export const buildCanvasAssetKey = buildFileAssetKey;
