import type {
  AuthUser,
  ConfirmAvatarUploadRequest,
  PresignAvatarUploadRequest,
  PresignAvatarUploadResponse,
} from '@mellon/shared';

import { apiClient } from '@/common/api/client';

export class AvatarUploadError extends Error {
  constructor() {
    super('Avatar upload failed');
    this.name = 'AvatarUploadError';
  }
}

export function presignAvatarUpload(
  input: PresignAvatarUploadRequest,
): Promise<PresignAvatarUploadResponse> {
  return apiClient.post<PresignAvatarUploadResponse>('/auth/me/avatar/presign', input);
}

export function confirmAvatarUpload(input: ConfirmAvatarUploadRequest): Promise<AuthUser> {
  return apiClient.post<AuthUser>('/auth/me/avatar/confirm', input);
}

export async function uploadAvatarFile(file: File) {
  const presigned = await presignAvatarUpload({
    contentType: file.type,
    contentLength: file.size,
  });

  const putResponse = await fetch(presigned.url, {
    method: 'PUT',
    body: file,
    headers: { 'Content-Type': file.type },
  });

  if (!putResponse.ok) {
    throw new AvatarUploadError();
  }

  return confirmAvatarUpload({ key: presigned.key });
}
