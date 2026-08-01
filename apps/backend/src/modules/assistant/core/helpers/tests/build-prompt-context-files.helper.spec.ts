import {
  buildPromptContextFiles,
  mergeMentionedFileIds,
  type LoadedWorkspaceFile,
} from '../build-prompt-context-files.helper';

function file(
  overrides: Partial<LoadedWorkspaceFile> & Pick<LoadedWorkspaceFile, 'id' | 'name'>,
): LoadedWorkspaceFile {
  return {
    type: 'MARKDOWN',
    content: { markdown: 'body' },
    ...overrides,
  };
}

describe('mergeMentionedFileIds', () => {
  it('appends new ids while preserving existing order and uniqueness', () => {
    expect(mergeMentionedFileIds(['a', 'b'], ['b', 'c', 'a'])).toEqual(['a', 'b', 'c']);
  });

  it('returns existing ids unchanged when nothing new is mentioned', () => {
    expect(mergeMentionedFileIds(['a'], [])).toEqual(['a']);
  });

  it('treats nullish existing or new lists as empty', () => {
    expect(mergeMentionedFileIds(undefined, ['a'])).toEqual(['a']);
    expect(mergeMentionedFileIds(null, ['a'])).toEqual(['a']);
    expect(mergeMentionedFileIds(['a'], undefined)).toEqual(['a']);
    expect(mergeMentionedFileIds(undefined, undefined)).toEqual([]);
  });
});

describe('buildPromptContextFiles', () => {
  it('marks the open file separately and skips mentioning it twice', () => {
    const open = file({ id: 'open-1', name: 'open.md', content: { markdown: 'open body' } });
    const mentioned = [
      open,
      file({ id: 'mention-1', name: 'other.md', content: { markdown: 'other body' } }),
    ];

    expect(buildPromptContextFiles({ openFile: open, mentionedFiles: mentioned })).toEqual([
      { name: 'open.md', body: 'open body', kind: 'open' },
      { name: 'other.md', body: 'other body', kind: 'mention' },
    ]);
  });

  it('omits the open slot when no open file is provided', () => {
    const mentioned = [
      file({ id: 'mention-1', name: 'only.md', content: { markdown: 'only body' } }),
    ];

    expect(buildPromptContextFiles({ openFile: null, mentionedFiles: mentioned })).toEqual([
      { name: 'only.md', body: 'only body', kind: 'mention' },
    ]);
  });
});
