import type {
  CreateFileRequest,
  FileBacklinkDto,
  FileDto,
  FileSearchResult,
  FileWithContentDto,
  MoveFileRequest,
  UpdateFileContentRequest,
  UpdateFileRequest,
} from '@mellon/shared';

import { apiClient } from '@/common/api/client';

export function listFiles(): Promise<FileDto[]> {
  return apiClient.get('/files');
}

export function searchFiles(query: string): Promise<FileSearchResult[]> {
  return apiClient.get(`/files/search?q=${encodeURIComponent(query)}`);
}

export function getFile(id: string): Promise<FileWithContentDto> {
  return apiClient.get(`/files/${id}`);
}

export function getFileBacklinks(id: string): Promise<FileBacklinkDto[]> {
  return apiClient.get(`/files/${id}/backlinks`);
}

export function createFile(body: CreateFileRequest): Promise<FileWithContentDto> {
  return apiClient.post('/files', body);
}

export function updateFile(id: string, body: UpdateFileRequest): Promise<FileWithContentDto> {
  return apiClient.patch(`/files/${id}`, body);
}

export function updateFileContent(
  id: string,
  body: UpdateFileContentRequest,
): Promise<FileWithContentDto> {
  return apiClient.patch(`/files/${id}/content`, body);
}

export function moveFile(id: string, body: MoveFileRequest): Promise<FileWithContentDto> {
  return apiClient.patch(`/files/${id}/move`, body);
}

export function duplicateFile(id: string): Promise<FileWithContentDto> {
  return apiClient.post(`/files/${id}/duplicate`);
}

export function deleteFile(id: string): Promise<void> {
  return apiClient.delete(`/files/${id}`);
}
