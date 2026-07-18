import type { FileLinkRewriteMap } from '@mellon/shared';

export type ExportPathEntry = {
  fileId: string;
  path: string;
};

export function relativeZipPath(fromPath: string, toPath: string): string {
  const fromDir = fromPath.split('/');
  fromDir.pop();

  const toParts = toPath.split('/');
  let shared = 0;
  while (
    shared < fromDir.length &&
    shared < toParts.length &&
    fromDir[shared] === toParts[shared]
  ) {
    shared++;
  }

  const up = fromDir.length - shared;
  const down = toParts.slice(shared);
  const segments = [...Array.from({ length: up }, () => '..'), ...down];
  return segments.join('/');
}

export function buildExportLinkRewriteMap(
  sourcePath: string,
  entries: ReadonlyArray<ExportPathEntry>,
): FileLinkRewriteMap {
  const map: Record<string, string> = {};
  for (const entry of entries) {
    map[entry.fileId] = relativeZipPath(sourcePath, entry.path);
  }
  return map;
}
