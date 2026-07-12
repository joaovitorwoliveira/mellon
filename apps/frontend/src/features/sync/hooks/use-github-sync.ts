import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { CreateRepoConnectionRequest, CreateSyncedFolderBindingRequest } from '@mellon/shared';

import { fileQueryKey, treeQueryKey } from '@/features/explorer/hooks/use-tree';
import { useActiveWorkspace } from '@/features/workspaces/store/active-workspace.store';

import * as githubSyncApi from '../api/github-sync.api';
import { splitRepoFullName } from '../utils/repo-full-name';

export function githubAppInfoQueryKey(workspaceId: string | null) {
  return ['github-sync', 'app', workspaceId] as const;
}

export function repoConnectionsQueryKey(workspaceId: string | null) {
  return ['github-sync', 'connections', workspaceId] as const;
}

export function installationRepositoriesQueryKey(
  workspaceId: string | null,
  installationId: number | null,
) {
  return ['github-sync', 'installations', workspaceId, installationId, 'repositories'] as const;
}

export function syncedFolderBindingsQueryKey(workspaceId: string | null) {
  return ['github-sync', 'bindings', workspaceId] as const;
}

export function syncedFileStatesQueryKey(workspaceId: string | null) {
  return ['github-sync', 'file-states', workspaceId] as const;
}

export function installationBranchesQueryKey(
  workspaceId: string | null,
  installationId: number | null,
  repoFullName: string | null,
) {
  return [
    'github-sync',
    'installations',
    workspaceId,
    installationId,
    'repositories',
    repoFullName,
    'branches',
  ] as const;
}

export function useGithubAppInfo() {
  const { activeWorkspaceId } = useActiveWorkspace();

  return useQuery({
    queryKey: githubAppInfoQueryKey(activeWorkspaceId),
    queryFn: githubSyncApi.getGithubAppInfo,
    enabled: !!activeWorkspaceId,
  });
}

export function useRepoConnections() {
  const { activeWorkspaceId } = useActiveWorkspace();

  return useQuery({
    queryKey: repoConnectionsQueryKey(activeWorkspaceId),
    queryFn: githubSyncApi.listRepoConnections,
    enabled: !!activeWorkspaceId,
  });
}

export function useCreateRepoConnection() {
  const qc = useQueryClient();
  const { activeWorkspaceId } = useActiveWorkspace();

  return useMutation({
    mutationFn: (body: CreateRepoConnectionRequest) => githubSyncApi.createRepoConnection(body),
    onSuccess: () => qc.invalidateQueries({ queryKey: repoConnectionsQueryKey(activeWorkspaceId) }),
  });
}

export function useDeleteRepoConnection() {
  const qc = useQueryClient();
  const { activeWorkspaceId } = useActiveWorkspace();

  return useMutation({
    mutationFn: (id: string) => githubSyncApi.deleteRepoConnection(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: repoConnectionsQueryKey(activeWorkspaceId) }),
  });
}

export function useInstallationRepositories(installationId: number | null) {
  const { activeWorkspaceId } = useActiveWorkspace();

  return useQuery({
    queryKey: installationRepositoriesQueryKey(activeWorkspaceId, installationId),
    queryFn: () => {
      if (installationId === null) throw new Error('installationId is required');
      return githubSyncApi.listInstallationRepositories(installationId);
    },
    enabled: !!activeWorkspaceId && installationId !== null,
  });
}

export function useInstallationBranches(
  installationId: number | null,
  repoFullName: string | null,
) {
  const { activeWorkspaceId } = useActiveWorkspace();

  return useQuery({
    queryKey: installationBranchesQueryKey(activeWorkspaceId, installationId, repoFullName),
    queryFn: () => {
      if (installationId === null || !repoFullName) {
        throw new Error('installationId and repoFullName are required');
      }
      const { owner, repo } = splitRepoFullName(repoFullName);
      return githubSyncApi.listInstallationBranches(installationId, owner, repo);
    },
    enabled: !!activeWorkspaceId && installationId !== null && !!repoFullName,
  });
}

export function useSyncedFolderBindings() {
  const { activeWorkspaceId } = useActiveWorkspace();

  return useQuery({
    queryKey: syncedFolderBindingsQueryKey(activeWorkspaceId),
    queryFn: githubSyncApi.listSyncedFolderBindings,
    enabled: !!activeWorkspaceId,
  });
}

export function useSyncedFileStates() {
  const { activeWorkspaceId } = useActiveWorkspace();

  return useQuery({
    queryKey: syncedFileStatesQueryKey(activeWorkspaceId),
    queryFn: githubSyncApi.listSyncedFileStates,
    enabled: !!activeWorkspaceId,
  });
}

export function useCreateSyncedFolderBinding() {
  const qc = useQueryClient();
  const { activeWorkspaceId } = useActiveWorkspace();

  return useMutation({
    mutationFn: (body: CreateSyncedFolderBindingRequest) =>
      githubSyncApi.createSyncedFolderBinding(body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: syncedFolderBindingsQueryKey(activeWorkspaceId) });
      void qc.invalidateQueries({ queryKey: syncedFileStatesQueryKey(activeWorkspaceId) });
      void qc.invalidateQueries({ queryKey: treeQueryKey(activeWorkspaceId) });
    },
  });
}

export function useRefreshSyncedFolderBinding() {
  const qc = useQueryClient();
  const { activeWorkspaceId } = useActiveWorkspace();

  return useMutation({
    mutationFn: (bindingId: string) => githubSyncApi.refreshSyncedFolderBinding(bindingId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: syncedFileStatesQueryKey(activeWorkspaceId) });
      void qc.invalidateQueries({ queryKey: syncedFolderBindingsQueryKey(activeWorkspaceId) });
      void qc.invalidateQueries({ queryKey: treeQueryKey(activeWorkspaceId) });
    },
  });
}

export function useUnlinkSyncedFolderBinding() {
  const qc = useQueryClient();
  const { activeWorkspaceId } = useActiveWorkspace();

  return useMutation({
    mutationFn: (bindingId: string) => githubSyncApi.unlinkSyncedFolderBinding(bindingId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: syncedFolderBindingsQueryKey(activeWorkspaceId) });
      void qc.invalidateQueries({ queryKey: syncedFileStatesQueryKey(activeWorkspaceId) });
      void qc.invalidateQueries({ queryKey: treeQueryKey(activeWorkspaceId) });
    },
  });
}

export function usePullSyncedFile() {
  const qc = useQueryClient();
  const { activeWorkspaceId } = useActiveWorkspace();

  return useMutation({
    mutationFn: (fileId: string) => githubSyncApi.pullSyncedFile(fileId),
    onSuccess: (result) => {
      qc.setQueryData(fileQueryKey(activeWorkspaceId, result.file.id), result.file);
      void qc.invalidateQueries({ queryKey: syncedFileStatesQueryKey(activeWorkspaceId) });
    },
  });
}

export function useKeepSyncedFile() {
  const qc = useQueryClient();
  const { activeWorkspaceId } = useActiveWorkspace();

  return useMutation({
    mutationFn: (fileId: string) => githubSyncApi.keepSyncedFile(fileId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: syncedFileStatesQueryKey(activeWorkspaceId) });
    },
  });
}

export function useMarkSyncedFileDeleted() {
  const qc = useQueryClient();
  const { activeWorkspaceId } = useActiveWorkspace();

  return useMutation({
    mutationFn: (fileId: string) => githubSyncApi.markSyncedFileDeleted(fileId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: syncedFileStatesQueryKey(activeWorkspaceId) });
      void qc.invalidateQueries({ queryKey: treeQueryKey(activeWorkspaceId) });
    },
  });
}

export function useRestoreSyncedFile() {
  const qc = useQueryClient();
  const { activeWorkspaceId } = useActiveWorkspace();

  return useMutation({
    mutationFn: (fileId: string) => githubSyncApi.restoreSyncedFile(fileId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: syncedFileStatesQueryKey(activeWorkspaceId) });
      void qc.invalidateQueries({ queryKey: treeQueryKey(activeWorkspaceId) });
    },
  });
}

export function useWritebackSyncedFile() {
  const qc = useQueryClient();
  const { activeWorkspaceId } = useActiveWorkspace();

  return useMutation({
    mutationFn: (fileId: string) => githubSyncApi.writebackSyncedFile(fileId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: syncedFileStatesQueryKey(activeWorkspaceId) });
      void qc.invalidateQueries({ queryKey: treeQueryKey(activeWorkspaceId) });
    },
  });
}

export function useWritebackSyncedFolderBinding() {
  const qc = useQueryClient();
  const { activeWorkspaceId } = useActiveWorkspace();

  return useMutation({
    mutationFn: ({ bindingId, fileIds }: { bindingId: string; fileIds?: string[] }) =>
      githubSyncApi.writebackSyncedFolderBinding(bindingId, fileIds),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: syncedFileStatesQueryKey(activeWorkspaceId) });
      void qc.invalidateQueries({ queryKey: treeQueryKey(activeWorkspaceId) });
    },
  });
}
