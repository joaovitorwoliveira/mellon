import { MELLON_FILE_LINK_SCHEME } from '@mellon/shared';

import { syncFileLinksForContent, type FileLinkIndexContract } from '../sync-file-links.helper';

const WORKSPACE_ID = '00000000-0000-4000-8000-000000000001';
const SOURCE_ID = '00000000-0000-4000-8000-000000000010';
const TARGET_A = '00000000-0000-4000-8000-000000000020';
const TARGET_B = '00000000-0000-4000-8000-000000000021';
const FOREIGN_ID = '00000000-0000-4000-8000-000000000099';

function markdownLink(targetId: string, label = 'Target'): string {
  return `[${label}](${MELLON_FILE_LINK_SCHEME}${targetId})`;
}

function makeIndex(overrides: Partial<FileLinkIndexContract> = {}): FileLinkIndexContract {
  return {
    findManyIdsInWorkspace: jest.fn().mockResolvedValue([]),
    replaceSourceFileLinks: jest.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

describe('syncFileLinksForContent', () => {
  it('stores validated links when creating content with targets', async () => {
    const index = makeIndex({
      findManyIdsInWorkspace: jest.fn().mockResolvedValue([TARGET_A]),
    });

    await syncFileLinksForContent(index, {
      workspaceId: WORKSPACE_ID,
      sourceFileId: SOURCE_ID,
      fileType: 'MARKDOWN',
      nextContent: { markdown: markdownLink(TARGET_A) },
    });

    expect(index.findManyIdsInWorkspace).toHaveBeenCalledWith(WORKSPACE_ID, [TARGET_A]);
    expect(index.replaceSourceFileLinks).toHaveBeenCalledWith(WORKSPACE_ID, SOURCE_ID, [TARGET_A]);
  });

  it('skips database writes when the resolved link set is unchanged', async () => {
    const index = makeIndex({
      findManyIdsInWorkspace: jest.fn().mockResolvedValue([TARGET_A]),
    });
    const content = { markdown: markdownLink(TARGET_A) };

    await syncFileLinksForContent(index, {
      workspaceId: WORKSPACE_ID,
      sourceFileId: SOURCE_ID,
      fileType: 'MARKDOWN',
      previousContent: content,
      nextContent: content,
    });

    expect(index.replaceSourceFileLinks).not.toHaveBeenCalled();
  });

  it('replaces links when content removes a target', async () => {
    const index = makeIndex({
      findManyIdsInWorkspace: jest.fn().mockResolvedValue([TARGET_A]),
    });

    await syncFileLinksForContent(index, {
      workspaceId: WORKSPACE_ID,
      sourceFileId: SOURCE_ID,
      fileType: 'MARKDOWN',
      previousContent: {
        markdown: `${markdownLink(TARGET_A)}\n${markdownLink(TARGET_B, 'Other')}`,
      },
      nextContent: { markdown: markdownLink(TARGET_A) },
    });

    expect(index.replaceSourceFileLinks).toHaveBeenCalledWith(WORKSPACE_ID, SOURCE_ID, [TARGET_A]);
  });

  it('does not query the database when the linked ids are unchanged', async () => {
    const index = makeIndex({
      findManyIdsInWorkspace: jest.fn().mockResolvedValue([TARGET_A]),
    });
    const content = { markdown: `${markdownLink(TARGET_A)}\ntrailing prose` };

    await syncFileLinksForContent(index, {
      workspaceId: WORKSPACE_ID,
      sourceFileId: SOURCE_ID,
      fileType: 'MARKDOWN',
      previousContent: content,
      nextContent: { markdown: `${markdownLink(TARGET_A)}\ntrailing prose edited` },
    });

    expect(index.findManyIdsInWorkspace).not.toHaveBeenCalled();
    expect(index.replaceSourceFileLinks).not.toHaveBeenCalled();
  });

  it('drops ids outside the workspace and self-links', async () => {
    const index = makeIndex({
      findManyIdsInWorkspace: jest.fn().mockResolvedValue([TARGET_A]),
    });

    await syncFileLinksForContent(index, {
      workspaceId: WORKSPACE_ID,
      sourceFileId: SOURCE_ID,
      fileType: 'MARKDOWN',
      nextContent: {
        markdown: `${markdownLink(SOURCE_ID, 'Self')}\n${markdownLink(TARGET_A)}\n${markdownLink(FOREIGN_ID, 'Foreign')}`,
      },
    });

    expect(index.findManyIdsInWorkspace).toHaveBeenCalledWith(WORKSPACE_ID, [TARGET_A, FOREIGN_ID]);
    expect(index.replaceSourceFileLinks).toHaveBeenCalledWith(WORKSPACE_ID, SOURCE_ID, [TARGET_A]);
  });

  it('clears links when all targets are removed', async () => {
    const index = makeIndex({
      findManyIdsInWorkspace: jest.fn().mockResolvedValueOnce([TARGET_A]).mockResolvedValueOnce([]),
    });

    await syncFileLinksForContent(index, {
      workspaceId: WORKSPACE_ID,
      sourceFileId: SOURCE_ID,
      fileType: 'MARKDOWN',
      previousContent: { markdown: markdownLink(TARGET_A) },
      nextContent: { markdown: 'plain text' },
    });

    expect(index.replaceSourceFileLinks).toHaveBeenCalledWith(WORKSPACE_ID, SOURCE_ID, []);
  });
});
