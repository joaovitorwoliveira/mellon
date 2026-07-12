import {
  nameCollides,
  type FileDto,
  type FileType,
  type FileWithContentDto,
  type FolderDto,
  type JsonValue,
} from '@mellon/shared';

export type TreeMaterializerDeps = {
  listFolders: (workspaceId: string) => Promise<FolderDto[]>;
  createFolder: (
    workspaceId: string,
    createdById: string,
    input: { name: string; parentId: string },
    excludeSocketId?: string,
  ) => Promise<FolderDto>;
  listFiles: (workspaceId: string, folderId: string) => Promise<FileDto[]>;
  createFile: (
    workspaceId: string,
    createdById: string,
    input: { name: string; type: FileType; content: JsonValue; folderId: string },
    excludeSocketId?: string,
  ) => Promise<FileWithContentDto>;
};

export type TreeMaterializerContext = {
  workspaceId: string;
  createdById: string;
  excludeSocketId?: string;
  boundFolderId: string;
};

export type MaterializedContent = {
  type: FileType;
  content: JsonValue;
};

export type MaterializeOutcome =
  | { created: true; fileId: string; foldersCreated: number; contentVersion: number }
  | { created: false };

export type TreeMaterializer = {
  materialize(
    relativePath: string,
    produceContent: () => Promise<MaterializedContent>,
  ): Promise<MaterializeOutcome>;
};

export async function createTreeMaterializer(
  deps: TreeMaterializerDeps,
  ctx: TreeMaterializerContext,
): Promise<TreeMaterializer> {
  const folderResolver = createFolderResolver(await deps.listFolders(ctx.workspaceId));
  const fileNamesByFolder = new Map<string, Set<string>>();

  const materialize = async (
    relativePath: string,
    produceContent: () => Promise<MaterializedContent>,
  ): Promise<MaterializeOutcome> => {
    const segments = relativePath.split('/');
    const fileName = segments.pop();
    if (!fileName) {
      return { created: false };
    }

    let targetFolderId = ctx.boundFolderId;
    let foldersCreated = 0;
    for (const segment of segments) {
      const existingId = folderResolver.find(targetFolderId, segment);
      if (existingId) {
        targetFolderId = existingId;
        continue;
      }
      const created = await deps.createFolder(
        ctx.workspaceId,
        ctx.createdById,
        { name: segment, parentId: targetFolderId },
        ctx.excludeSocketId,
      );
      folderResolver.register(targetFolderId, segment, created.id);
      fileNamesByFolder.set(created.id, new Set());
      foldersCreated += 1;
      targetFolderId = created.id;
    }

    const existingNames = await resolveFileNames(
      deps,
      ctx.workspaceId,
      targetFolderId,
      fileNamesByFolder,
    );
    if (nameCollides({ name: fileName, siblingNames: [...existingNames] })) {
      return { created: false };
    }

    const { type, content } = await produceContent();
    const file = await deps.createFile(
      ctx.workspaceId,
      ctx.createdById,
      { name: fileName, type, content, folderId: targetFolderId },
      ctx.excludeSocketId,
    );
    existingNames.add(fileName);
    return { created: true, fileId: file.id, foldersCreated, contentVersion: file.contentVersion };
  };

  return { materialize };
}

type FolderResolver = {
  find: (parentId: string, name: string) => string | undefined;
  register: (parentId: string, name: string, id: string) => void;
};

function createFolderResolver(folders: FolderDto[]): FolderResolver {
  const byParent = new Map<string, Map<string, string>>();
  const register = (parentId: string, name: string, id: string): void => {
    const children = byParent.get(parentId) ?? new Map<string, string>();
    children.set(name.toLowerCase(), id);
    byParent.set(parentId, children);
  };
  for (const folder of folders) {
    if (!folder.parentId) continue;
    register(folder.parentId, folder.name, folder.id);
  }
  return {
    find: (parentId, name) => byParent.get(parentId)?.get(name.toLowerCase()),
    register,
  };
}

async function resolveFileNames(
  deps: Pick<TreeMaterializerDeps, 'listFiles'>,
  workspaceId: string,
  folderId: string,
  cache: Map<string, Set<string>>,
): Promise<Set<string>> {
  const cached = cache.get(folderId);
  if (cached) return cached;
  const files = await deps.listFiles(workspaceId, folderId);
  const names = new Set(files.map((file) => file.name));
  cache.set(folderId, names);
  return names;
}
