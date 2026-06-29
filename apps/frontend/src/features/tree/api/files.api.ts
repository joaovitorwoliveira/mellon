import type {
  CreateFileRequest,
  FileDto,
  FileWithContentDto,
  UpdateFileRequest,
} from '@mellon/shared';

import { apiClient } from '@/common/api/client';

export function listFiles(): Promise<FileDto[]> {
  return apiClient.get('/files');
}

export function getFile(id: string): Promise<FileWithContentDto> {
  return apiClient.get(`/files/${id}`);
}

export function createFile(body: CreateFileRequest): Promise<FileWithContentDto> {
  return apiClient.post('/files', body);
}

export function updateFile(id: string, body: UpdateFileRequest): Promise<FileWithContentDto> {
  return apiClient.patch(`/files/${id}`, body);
}

export function deleteFile(id: string): Promise<void> {
  return apiClient.delete(`/files/${id}`);
}
