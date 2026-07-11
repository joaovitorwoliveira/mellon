import type { GithubTreeEntry } from '../../../../../github-app/types';
import { selectImportEntries } from '../select-import-entries.helper';

const tree: GithubTreeEntry[] = [
  { path: 'docs', type: 'tree', sha: 't1' },
  { path: 'docs/readme.md', type: 'blob', sha: 'b1', size: 10 },
  { path: 'docs/notes.txt', type: 'blob', sha: 'b2', size: 20 },
  { path: 'docs/logo.png', type: 'blob', sha: 'b3', size: 30 },
  { path: 'docs/guides/setup.MD', type: 'blob', sha: 'b4', size: 40 },
  { path: 'src/index.ts', type: 'blob', sha: 'b5', size: 50 },
  { path: 'root.md', type: 'blob', sha: 'b6', size: 60 },
];

describe('selectImportEntries', () => {
  it('keeps only md/txt blobs under the repo path with relative paths', () => {
    const result = selectImportEntries(tree, 'docs');

    expect(result).toEqual([
      { repoPath: 'docs/readme.md', relativePath: 'readme.md', sha: 'b1', size: 10 },
      { repoPath: 'docs/notes.txt', relativePath: 'notes.txt', sha: 'b2', size: 20 },
      { repoPath: 'docs/guides/setup.MD', relativePath: 'guides/setup.MD', sha: 'b4', size: 40 },
    ]);
  });

  it('matches case-insensitively on the extension', () => {
    const result = selectImportEntries(
      [{ path: 'README.MD', type: 'blob', sha: 'b1', size: 1 }],
      '',
    );

    expect(result.map((blob) => blob.repoPath)).toEqual(['README.MD']);
  });

  it('imports the whole repo when the path is the root', () => {
    const result = selectImportEntries(tree, '');

    expect(result.map((blob) => blob.repoPath)).toEqual([
      'docs/readme.md',
      'docs/notes.txt',
      'docs/guides/setup.MD',
      'root.md',
    ]);
  });

  it('does not treat a sibling prefix as being under the path', () => {
    const result = selectImportEntries(
      [{ path: 'documentation/readme.md', type: 'blob', sha: 'b1', size: 1 }],
      'docs',
    );

    expect(result).toEqual([]);
  });

  it('defaults size to zero when the tree entry omits it', () => {
    const result = selectImportEntries([{ path: 'a.md', type: 'blob', sha: 'b1' }], '');

    expect(result[0].size).toBe(0);
  });
});
