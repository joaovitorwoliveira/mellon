import type { CreateFolderRequest, FolderDto, UpdateFolderRequest } from '@mellon/shared';

import { apiClient } from '@/common/api/client';

export function listFolders(): Promise<FolderDto[]> {
  return apiClient.get('/folders');
}

export function createFolder(body: CreateFolderRequest): Promise<FolderDto> {
  return apiClient.post('/folders', body);
}

export function updateFolder(id: string, body: UpdateFolderRequest): Promise<FolderDto> {
  return apiClient.patch(`/folders/${id}`, body);
}

export function deleteFolder(id: string): Promise<void> {
  return apiClient.delete(`/folders/${id}`);
}
