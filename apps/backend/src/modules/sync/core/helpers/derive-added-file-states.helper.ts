import type {
  DivergenceKind,
  FileDto,
  FileType,
  FolderDto,
  SyncedFileStateDto,
} from '@mellon/shared';

const ELIGIBLE_TYPES: ReadonlySet<FileType> = new Set(['MARKDOWN', 'TEXT']);
const NO_BASELINE_SHA = '';
const ADDED_DIVERGENCE: DivergenceKind = 'added';
const PATH_SEPARATOR = '/';

export type DeriveAddedFileStatesInput = {
  binding: { id: string; folderId: string; repoPath: string };
  subtreeFolders: FolderDto[];
  subtreeFiles: FileDto[];
  persistedFileIds: ReadonlySet<string>;
};

export function deriveAddedFileStates(input: DeriveAddedFileStatesInput): SyncedFileStateDto[] {
  const segmentsByFolderId = buildFolderPathSegments(input.subtreeFolders, input.binding.folderId);

  const results: SyncedFileStateDto[] = [];
  for (const file of input.subtreeFiles) {
    if (!ELIGIBLE_TYPES.has(file.type)) continue;
    if (input.persistedFileIds.has(file.id)) continue;
    if (!file.folderId) continue;
    const segments = segmentsByFolderId.get(file.folderId);
    if (!segments) continue;

    const pathParts = [input.binding.repoPath, ...segments, file.name].filter(
      (part) => part.length > 0,
    );
    results.push({
      fileId: file.id,
      bindingId: input.binding.id,
      repoPath: pathParts.join(PATH_SEPARATOR),
      tipSha: NO_BASELINE_SHA,
      divergence: ADDED_DIVERGENCE,
      writebackPr: null,
    });
  }
  return results;
}

function buildFolderPathSegments(
  folders: FolderDto[],
  rootFolderId: string,
): Map<string, string[]> {
  const byId = new Map(folders.map((folder) => [folder.id, folder]));
  const cache = new Map<string, string[]>();

  function resolve(folderId: string): string[] {
    if (folderId === rootFolderId) return [];
    const cached = cache.get(folderId);
    if (cached) return cached;
    const folder = byId.get(folderId);
    if (!folder || folder.parentId === null) {
      throw new Error(
        `Folder ${folderId} is not part of the bound subtree rooted at ${rootFolderId}`,
      );
    }
    const segments = [...resolve(folder.parentId), folder.name];
    cache.set(folderId, segments);
    return segments;
  }

  const map = new Map<string, string[]>();
  for (const folder of folders) {
    map.set(folder.id, resolve(folder.id));
  }
  return map;
}
