import type {
  ConfirmAssetUploadRequest,
  ConfirmAssetUploadResponse,
  PresignAssetUploadRequest,
  PresignAssetUploadResponse,
} from '@mellon/shared';

import { apiClient } from '@/common/api/client';

export function presignAssetUpload(
  mellonFileId: string,
  input: PresignAssetUploadRequest,
): Promise<PresignAssetUploadResponse> {
  return apiClient.post<PresignAssetUploadResponse>(
    `/files/${mellonFileId}/assets/presign`,
    input,
  );
}

export function confirmAssetUpload(
  mellonFileId: string,
  input: ConfirmAssetUploadRequest,
): Promise<ConfirmAssetUploadResponse> {
  return apiClient.post<ConfirmAssetUploadResponse>(
    `/files/${mellonFileId}/assets/confirm`,
    input,
  );
}

export async function uploadCanvasAsset(
  mellonFileId: string,
  excalidrawFileId: string,
  file: Blob,
  mimeType: string,
): Promise<ConfirmAssetUploadResponse> {
  const presigned = await presignAssetUpload(mellonFileId, {
    contentType: mimeType,
    contentLength: file.size,
    excalidrawFileId,
  });

  const putResponse = await fetch(presigned.url, {
    method: 'PUT',
    body: file,
    headers: { 'Content-Type': mimeType },
  });

  if (!putResponse.ok) {
    throw new Error('Canvas asset upload failed');
  }

  return confirmAssetUpload(mellonFileId, {
    key: presigned.key,
    excalidrawFileId,
    mimeType,
  });
}
