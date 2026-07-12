import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type {
  CreateFileRequest,
  CreateFolderRequest,
  DevDocTemplateId,
  FileContentConflict,
  FileSearchResult,
  FileWithContentDto,
  FolderDto,
  JsonValue,
  Locale,
} from '@mellon/shared';
import { contentForDevDocTemplate, getDevDocTemplate } from '@mellon/shared';

import { ApiError } from '@/common/api/client';
import { useErrorMessage } from '@/common/hooks/use-error-message';
import { useTranslation } from '@/common/i18n';
import { toast } from '@/common/store/toast.store';
import { useNavigation } from '@/features/explorer/store/navigation.store';
import type { FileKind, TreeNode } from '@/features/explorer/types/tree.types';
import { FileConflictError } from '@/features/explorer/utils/file-conflict-error';
import { resolveCollision, siblingFileNames } from '@/features/explorer/utils/import-files';
import { folderPathIds, resolveCreateParentId } from '@/features/explorer/utils/tree';
import {
  insertFileNode,
  insertFolderNode,
  moveNode,
  removeNode,
  renameNode,
} from '@/features/explorer/utils/tree-cache';
import { syncedFileStatesQueryKey } from '@/features/sync/hooks/use-github-sync';
import { useActiveWorkspace } from '@/features/workspaces/store/active-workspace.store';

import * as filesApi from '../api/files.api';
import * as foldersApi from '../api/folders.api';
import { buildTree, kindToFileType } from '../utils/build-tree';
import { defaultNodeNameKey } from '../utils/default-node-name';

const TREE_STALE_TIME_MS = Infinity;
const FILE_STALE_TIME_BELOW_PRESIGN_EXPIRY_MS = 50 * 60_000;
const FILE_GC_TIME_MS = 30 * 60_000;
export const SEARCH_MIN_QUERY_LENGTH = 2;

export function treeQueryKey(workspaceId: string | null) {
  return ['tree', workspaceId] as const;
}

export function fileQueryKey(workspaceId: string | null, fileId: string | null) {
  return ['file', workspaceId, fileId] as const;
}

export function fileSearchQueryKey(workspaceId: string | null, query: string) {
  return ['file-search', workspaceId, query] as const;
}

async function fetchTree(locale: Locale) {
  const [folders, files] = await Promise.all([foldersApi.listFolders(), filesApi.listFiles()]);
  return buildTree(folders, files, locale);
}

export function useTree() {
  const { activeWorkspaceId } = useActiveWorkspace();
  const { locale } = useTranslation();

  return useQuery({
    queryKey: treeQueryKey(activeWorkspaceId),
    queryFn: () => fetchTree(locale),
    enabled: !!activeWorkspaceId,
    staleTime: TREE_STALE_TIME_MS,
  });
}

export function useFile(fileId: string | null) {
  const { activeWorkspaceId } = useActiveWorkspace();

  return useQuery({
    queryKey: fileQueryKey(activeWorkspaceId, fileId),
    queryFn: () => filesApi.getFile(fileId!),
    enabled: !!activeWorkspaceId && !!fileId,
    staleTime: FILE_STALE_TIME_BELOW_PRESIGN_EXPIRY_MS,
    gcTime: FILE_GC_TIME_MS,
  });
}

export function useFileSearch(query: string) {
  const { activeWorkspaceId } = useActiveWorkspace();
  const trimmed = query.trim();

  return useQuery<FileSearchResult[]>({
    queryKey: fileSearchQueryKey(activeWorkspaceId, trimmed),
    queryFn: () => filesApi.searchFiles(trimmed),
    enabled: !!activeWorkspaceId && trimmed.length >= SEARCH_MIN_QUERY_LENGTH,
    staleTime: 0,
    placeholderData: keepPreviousData,
  });
}

export function useCreateFile() {
  const qc = useQueryClient();
  const { activeWorkspaceId } = useActiveWorkspace();
  const { locale } = useTranslation();

  return useMutation({
    mutationFn: (body: CreateFileRequest) => filesApi.createFile(body),
    onSuccess: (file) => {
      qc.setQueryData<TreeNode[]>(treeQueryKey(activeWorkspaceId), (prev) =>
        insertFileNode(prev ?? [], file, locale),
      );
      qc.setQueryData(fileQueryKey(activeWorkspaceId, file.id), file);
      void qc.invalidateQueries({ queryKey: syncedFileStatesQueryKey(activeWorkspaceId) });
    },
  });
}

export function useCreateFolder() {
  const qc = useQueryClient();
  const { activeWorkspaceId } = useActiveWorkspace();

  return useMutation({
    mutationFn: (body: CreateFolderRequest) => foldersApi.createFolder(body),
    onSuccess: (folder) =>
      qc.setQueryData<TreeNode[]>(treeQueryKey(activeWorkspaceId), (prev) =>
        insertFolderNode(prev ?? [], folder),
      ),
  });
}

export function useCreateTreeNode() {
  const { t } = useTranslation();
  const errorMessage = useErrorMessage();
  const createFile = useCreateFile();
  const createFolder = useCreateFolder();
  const select = useNavigation((s) => s.select);
  const expandFolders = useNavigation((s) => s.expandFolders);
  const setPendingRename = useNavigation((s) => s.setPendingRename);
  const selected = useNavigation((s) => s.selected);
  const { data: tree = [] } = useTree();

  return async (kind: FileKind | 'folder', folderId?: string | null) => {
    try {
      const parent = folderId !== undefined ? folderId : resolveCreateParentId(tree, selected);

      if (parent) expandFolders(folderPathIds(tree, parent));

      if (kind === 'folder') {
        const folder = await createFolder.mutateAsync({
          name: t(defaultNodeNameKey('folder')),
          parentId: parent,
        });
        expandFolders([...(parent ? folderPathIds(tree, parent) : []), folder.id]);
        select(folder.id);
        setPendingRename({ id: folder.id, name: folder.name });
        return;
      }

      const file = await createFile.mutateAsync({
        name: t(defaultNodeNameKey(kind)),
        type: kindToFileType(kind),
        folderId: parent,
      });
      select(file.id);
      setPendingRename({ id: file.id, name: file.name });
    } catch (err) {
      toast.error(errorMessage(err) ?? t('explorer.tree.createFailed'));
    }
  };
}

export function useCreateFromTemplate() {
  const { t } = useTranslation();
  const errorMessage = useErrorMessage();
  const createFile = useCreateFile();
  const select = useNavigation((s) => s.select);
  const expandFolders = useNavigation((s) => s.expandFolders);
  const setPendingRename = useNavigation((s) => s.setPendingRename);
  const selected = useNavigation((s) => s.selected);
  const { data: tree = [] } = useTree();

  return async (templateId: DevDocTemplateId, folderId?: string | null) => {
    const template = getDevDocTemplate(templateId);
    if (!template) {
      toast.error(t('explorer.tree.unknownTemplate'));
      return;
    }

    try {
      const parent = folderId !== undefined ? folderId : resolveCreateParentId(tree, selected);
      if (parent) expandFolders(folderPathIds(tree, parent));

      const siblings = siblingFileNames(tree, parent);
      const name = resolveCollision(template.defaultFileName, siblings);

      const file = await createFile.mutateAsync({
        name,
        type: template.type,
        folderId: parent,
        content: contentForDevDocTemplate(template),
      });
      select(file.id);
      setPendingRename({ id: file.id, name: file.name });
      return file;
    } catch (err) {
      toast.error(errorMessage(err) ?? t('explorer.tree.createFromTemplateFailed'));
    }
  };
}

export function useRenameNode() {
  const qc = useQueryClient();
  const { activeWorkspaceId } = useActiveWorkspace();

  return useMutation({
    mutationFn: async ({ id, isFolder, name }: { id: string; isFolder: boolean; name: string }) => {
      if (isFolder) return foldersApi.updateFolder(id, { name });
      return filesApi.updateFile(id, { name });
    },
    onSuccess: (data, vars) => {
      qc.setQueryData<TreeNode[]>(treeQueryKey(activeWorkspaceId), (prev) =>
        renameNode(prev ?? [], vars.id, data.name),
      );
      if (!vars.isFolder) {
        qc.setQueryData<FileWithContentDto>(fileQueryKey(activeWorkspaceId, vars.id), (prev) =>
          prev ? { ...prev, name: data.name } : prev,
        );
      }
    },
  });
}

export function useDeleteNode() {
  const qc = useQueryClient();
  const { activeWorkspaceId } = useActiveWorkspace();
  const selected = useNavigation((s) => s.selected);
  const goHome = useNavigation((s) => s.goHome);

  return useMutation({
    mutationFn: async ({ id, isFolder }: { id: string; isFolder: boolean }) => {
      if (isFolder) return foldersApi.deleteFolder(id);
      return filesApi.deleteFile(id);
    },
    onSuccess: (_data, vars) => {
      qc.setQueryData<TreeNode[]>(treeQueryKey(activeWorkspaceId), (prev) =>
        removeNode(prev ?? [], vars.id),
      );
      qc.removeQueries({ queryKey: fileQueryKey(activeWorkspaceId, vars.id) });
      if (selected === vars.id) goHome();
    },
  });
}

type DuplicateNodeResult =
  { isFolder: true; node: FolderDto } | { isFolder: false; node: FileWithContentDto };

export function useDuplicateNode() {
  const qc = useQueryClient();
  const { activeWorkspaceId } = useActiveWorkspace();
  const select = useNavigation((s) => s.select);
  const expandFolders = useNavigation((s) => s.expandFolders);
  const { data: tree = [] } = useTree();
  const { locale } = useTranslation();

  return useMutation({
    mutationFn: async ({
      id,
      isFolder,
    }: {
      id: string;
      isFolder: boolean;
    }): Promise<DuplicateNodeResult> => {
      if (isFolder) return { isFolder: true, node: await foldersApi.duplicateFolder(id) };
      return { isFolder: false, node: await filesApi.duplicateFile(id) };
    },
    onSuccess: (result) => {
      if (result.isFolder) {
        void qc.invalidateQueries({ queryKey: treeQueryKey(activeWorkspaceId) });
        select(result.node.id);
        if (result.node.parentId) expandFolders(folderPathIds(tree, result.node.parentId));
      } else {
        const file = result.node;
        qc.setQueryData<TreeNode[]>(treeQueryKey(activeWorkspaceId), (prev) =>
          insertFileNode(prev ?? [], file, locale),
        );
        qc.setQueryData(fileQueryKey(activeWorkspaceId, file.id), file);
        select(file.id);
        if (file.folderId) expandFolders(folderPathIds(tree, file.folderId));
      }
    },
  });
}

export function useMoveNode() {
  const qc = useQueryClient();
  const { activeWorkspaceId } = useActiveWorkspace();
  const expandFolders = useNavigation((s) => s.expandFolders);

  return useMutation({
    mutationFn: async ({
      id,
      isFolder,
      parentId,
    }: {
      id: string;
      isFolder: boolean;
      parentId: string | null;
    }) => {
      if (isFolder) return foldersApi.moveFolder(id, { parentId });
      return filesApi.moveFile(id, { folderId: parentId });
    },
    onSuccess: (_data, vars) => {
      qc.setQueryData<TreeNode[]>(treeQueryKey(activeWorkspaceId), (prev) =>
        moveNode(prev ?? [], vars.id, vars.parentId),
      );
      if (vars.parentId) expandFolders([vars.parentId]);
    },
  });
}

export function useUpdateFileContent() {
  const qc = useQueryClient();
  const { activeWorkspaceId } = useActiveWorkspace();

  return useMutation({
    mutationFn: async ({
      id,
      content,
      expectedContentVersion,
    }: {
      id: string;
      content: JsonValue;
      expectedContentVersion: number;
    }) => {
      try {
        return await filesApi.updateFileContent(id, { content, expectedContentVersion });
      } catch (error) {
        if (error instanceof ApiError && error.status === 409) {
          throw new FileConflictError(error.body as FileContentConflict);
        }
        throw error;
      }
    },
    onSuccess: (file) => {
      qc.setQueryData<FileWithContentDto>(fileQueryKey(activeWorkspaceId, file.id), (prev) =>
        prev
          ? {
              ...prev,
              updatedAt: file.updatedAt,
              content: file.content,
              contentVersion: file.contentVersion,
            }
          : file,
      );
      void qc.invalidateQueries({ queryKey: syncedFileStatesQueryKey(activeWorkspaceId) });
    },
  });
}
