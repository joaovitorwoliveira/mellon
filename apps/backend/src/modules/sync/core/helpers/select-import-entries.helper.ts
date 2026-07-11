import type { GithubTreeEntry } from '../../../../github-app/types';

const BLOB_TYPE = 'blob';
const IMPORT_EXTENSIONS = ['.md', '.txt'];

export type ImportBlob = {
  repoPath: string;
  relativePath: string;
  sha: string;
  size: number;
};

export function selectImportEntries(
  entries: GithubTreeEntry[],
  normalizedRepoPath: string,
): ImportBlob[] {
  const prefix = normalizedRepoPath === '' ? '' : `${normalizedRepoPath}/`;
  const blobs: ImportBlob[] = [];
  for (const entry of entries) {
    if (entry.type !== BLOB_TYPE) continue;
    if (prefix !== '' && !entry.path.startsWith(prefix)) continue;
    const relativePath = entry.path.slice(prefix.length);
    if (relativePath.length === 0) continue;
    if (!hasImportExtension(relativePath)) continue;
    blobs.push({
      repoPath: entry.path,
      relativePath,
      sha: entry.sha,
      size: entry.size ?? 0,
    });
  }
  return blobs;
}

function hasImportExtension(path: string): boolean {
  const lower = path.toLowerCase();
  return IMPORT_EXTENSIONS.some((extension) => lower.endsWith(extension));
}
