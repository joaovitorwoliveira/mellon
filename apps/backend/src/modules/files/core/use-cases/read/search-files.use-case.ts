import type { FileSearchResult } from '@mellon/shared';

import type { FileRepositoryContract } from '../../../types';

export type SearchFilesDeps = {
  repository: Pick<FileRepositoryContract, 'searchByWorkspace'>;
};

export type SearchFilesInput = { workspaceId: string; query: string; limit: number };

export function searchFilesUseCase(
  deps: SearchFilesDeps,
  input: SearchFilesInput,
): Promise<FileSearchResult[]> {
  return deps.repository.searchByWorkspace(input.workspaceId, input.query, input.limit);
}
