import type { FileSearchResult } from '@mellon/shared';

import { searchFilesUseCase } from '../search-files.use-case';

describe('searchFilesUseCase', () => {
  it('forwards the workspace, query, and limit to the repository', async () => {
    const results: FileSearchResult[] = [
      { fileId: 'file-1', name: 'Notes.md', type: 'MARKDOWN', folderId: 'folder-1', snippet: 'hi' },
    ];
    const searchByWorkspace = jest.fn().mockResolvedValue(results);

    const result = await searchFilesUseCase(
      { repository: { searchByWorkspace } },
      { workspaceId: 'workspace-1', query: 'budget', limit: 8 },
    );

    expect(searchByWorkspace).toHaveBeenCalledWith('workspace-1', 'budget', 8);
    expect(result).toBe(results);
  });
});
