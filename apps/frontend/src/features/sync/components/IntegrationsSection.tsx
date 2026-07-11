import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import type { GithubRepositoryOption, RepoConnectionDto } from '@mellon/shared';

import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { GithubIcon } from '@/common/components/icons';
import { Badge, Button, MenuItem, QueryError, Skeleton } from '@/common/components/ui';
import { useErrorMessage } from '@/common/hooks/use-error-message';
import { formatDate, useTranslation } from '@/common/i18n';
import { toast } from '@/common/store/toast.store';
import { useWorkspaceCanEdit } from '@/features/workspaces/hooks/use-workspace-can-edit';
import { useActiveWorkspace } from '@/features/workspaces/store/active-workspace.store';

import {
  useCreateRepoConnection,
  useDeleteRepoConnection,
  useGithubAppInfo,
  useInstallationBranches,
  useInstallationRepositories,
  useRepoConnections,
} from '../hooks/use-github-sync';

const INSTALLATION_ID_PARAM = 'installation_id';

function ConnectionsSkeleton() {
  return (
    <div className="flex flex-col gap-2" aria-hidden="true">
      {Array.from({ length: 2 }, (_, i) => (
        <div
          key={i}
          className="flex items-center justify-between gap-3 rounded-[10px] border border-border-subtle bg-bg-surface px-4 py-3"
        >
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <Skeleton className="h-[13px] w-40" />
            <Skeleton className="h-[11px] w-56" />
          </div>
          <Skeleton className="h-7 w-24 shrink-0 rounded-[6px]" />
        </div>
      ))}
    </div>
  );
}

function ConnectRepositoryButton() {
  const { t } = useTranslation();
  const errorMessage = useErrorMessage();
  const appInfo = useGithubAppInfo();

  const handleClick = () => {
    if (!appInfo.data) {
      toast.error(errorMessage(appInfo.error) ?? t('sync.integrations.appInfoFailed'));
      return;
    }
    window.location.href = appInfo.data.installUrl;
  };

  return (
    <Button variant="accent-subtle" size="sm" className="gap-1.5" onClick={handleClick}>
      <GithubIcon size={14} />
      {t('sync.integrations.connectRepository')}
    </Button>
  );
}

type FinishConnectingPanelProps = {
  installationId: number;
  onClose: () => void;
};

function FinishConnectingPanel({ installationId, onClose }: FinishConnectingPanelProps) {
  const { t } = useTranslation();
  const errorMessage = useErrorMessage();
  const [selectedRepo, setSelectedRepo] = useState<GithubRepositoryOption | null>(null);
  const [selectedBranchName, setSelectedBranchName] = useState<string | null>(null);

  const repositories = useInstallationRepositories(installationId);
  const branches = useInstallationBranches(installationId, selectedRepo?.fullName ?? null);
  const createConnection = useCreateRepoConnection();

  useEffect(() => {
    if (!branches.data || selectedBranchName) return;
    const defaultBranch = branches.data.find((b) => b.isDefault) ?? branches.data[0];
    if (defaultBranch) setSelectedBranchName(defaultBranch.name);
  }, [branches.data, selectedBranchName]);

  const handleSelectRepo = (repo: GithubRepositoryOption) => {
    setSelectedRepo(repo);
    setSelectedBranchName(null);
  };

  const handleConfirm = async () => {
    if (!selectedRepo || !selectedBranchName) return;
    try {
      await createConnection.mutateAsync({
        installationId,
        repoFullName: selectedRepo.fullName,
        branch: selectedBranchName,
      });
      toast.success(t('sync.integrations.finishConnecting.connected'));
      onClose();
    } catch (err) {
      toast.error(errorMessage(err) ?? t('sync.integrations.finishConnecting.connectFailed'));
    }
  };

  return (
    <div className="mb-8 rounded-[10px] border border-accent-border bg-accent-subtle p-4">
      <div className="mb-1 text-[13px] font-medium text-text-primary">
        {t('sync.integrations.finishConnecting.title')}
      </div>
      <div className="mb-4 text-[12px] text-text-secondary">
        {t('sync.integrations.finishConnecting.description')}
      </div>

      <div className="mb-4">
        <div className="mb-1.5 text-[11px] font-medium text-text-secondary">
          {t('sync.integrations.finishConnecting.repositoryLabel')}
        </div>
        {repositories.isLoading ? (
          <Skeleton className="h-8 w-full" />
        ) : repositories.isError ? (
          <QueryError
            message={
              errorMessage(repositories.error) ??
              t('sync.integrations.finishConnecting.loadRepositoriesFailed')
            }
            onRetry={() => void repositories.refetch()}
          />
        ) : (repositories.data ?? []).length === 0 ? (
          <p className="text-[12px] text-text-muted">
            {t('sync.integrations.finishConnecting.noRepositories')}
          </p>
        ) : (
          <div className="max-h-[180px] overflow-y-auto rounded-[8px] border border-border-default bg-bg-surface">
            {(repositories.data ?? []).map((repo) => (
              <MenuItem
                key={repo.id}
                onClick={() => handleSelectRepo(repo)}
                className={selectedRepo?.id === repo.id ? 'bg-bg-elevated text-text-primary' : ''}
              >
                {repo.fullName}
              </MenuItem>
            ))}
          </div>
        )}
      </div>

      {selectedRepo && (
        <div className="mb-4">
          <div className="mb-1.5 text-[11px] font-medium text-text-secondary">
            {t('sync.integrations.finishConnecting.branchLabel')}
          </div>
          {branches.isLoading ? (
            <Skeleton className="h-8 w-full" />
          ) : branches.isError ? (
            <QueryError
              message={
                errorMessage(branches.error) ??
                t('sync.integrations.finishConnecting.loadBranchesFailed')
              }
              onRetry={() => void branches.refetch()}
            />
          ) : (
            <div className="max-h-[180px] overflow-y-auto rounded-[8px] border border-border-default bg-bg-surface">
              {(branches.data ?? []).map((branch) => (
                <MenuItem
                  key={branch.name}
                  onClick={() => setSelectedBranchName(branch.name)}
                  className={
                    selectedBranchName === branch.name ? 'bg-bg-elevated text-text-primary' : ''
                  }
                >
                  {branch.name}
                </MenuItem>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="flex gap-2">
        <Button
          size="sm"
          onClick={() => void handleConfirm()}
          disabled={!selectedRepo || !selectedBranchName || createConnection.isPending}
        >
          {createConnection.isPending
            ? t('sync.integrations.finishConnecting.connecting')
            : t('sync.integrations.finishConnecting.confirm')}
        </Button>
        <Button size="sm" variant="secondary" onClick={onClose}>
          {t('sync.integrations.finishConnecting.cancel')}
        </Button>
      </div>
    </div>
  );
}

export function IntegrationsSection() {
  const { t, locale } = useTranslation();
  const errorMessage = useErrorMessage();
  const activeWorkspace = useActiveWorkspace((s) => s.activeWorkspace);
  const canEdit = useWorkspaceCanEdit();
  const canManage = (activeWorkspace?.isOwner ?? false) && canEdit;
  const [searchParams, setSearchParams] = useSearchParams();
  const [disconnectTarget, setDisconnectTarget] = useState<RepoConnectionDto | null>(null);

  const connections = useRepoConnections();
  const deleteConnection = useDeleteRepoConnection();

  const installationIdParam = searchParams.get(INSTALLATION_ID_PARAM);
  const parsedInstallationId = installationIdParam ? Number(installationIdParam) : null;
  const installationId =
    parsedInstallationId !== null && Number.isFinite(parsedInstallationId)
      ? parsedInstallationId
      : null;

  const clearInstallationParam = () => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete(INSTALLATION_ID_PARAM);
        return next;
      },
      { replace: true },
    );
  };

  const handleDisconnect = async () => {
    if (!disconnectTarget) return;
    const target = disconnectTarget;
    setDisconnectTarget(null);
    try {
      await deleteConnection.mutateAsync(target.id);
      toast.success(t('sync.integrations.disconnected'));
    } catch (err) {
      toast.error(errorMessage(err) ?? t('sync.integrations.disconnectFailed'));
    }
  };

  return (
    <>
      <div className="mb-1 text-[18px] font-semibold tracking-[-0.01em]">
        {t('sync.integrations.title')}
      </div>
      <div className="mb-[30px] text-[13px] text-text-secondary">
        {t('sync.integrations.descriptionPrefix')} <strong>{activeWorkspace?.name}</strong>.
      </div>

      {canManage && installationId !== null && (
        <FinishConnectingPanel installationId={installationId} onClose={clearInstallationParam} />
      )}

      <div className="mb-3 flex items-center justify-between">
        <div className="text-[13px] font-medium">
          {t('sync.integrations.title')}
          {connections.data ? ` (${connections.data.length})` : ''}
        </div>
        {canManage && <ConnectRepositoryButton />}
      </div>

      {connections.isLoading ? (
        <ConnectionsSkeleton />
      ) : connections.isError ? (
        <QueryError
          message={errorMessage(connections.error) ?? t('sync.integrations.loadFailed')}
          onRetry={() => void connections.refetch()}
        />
      ) : (connections.data ?? []).length === 0 ? (
        <p className="rounded-[10px] border border-border-subtle bg-bg-surface px-4 py-6 text-center text-[12.5px] text-text-muted">
          {t('sync.integrations.noneYet')}
        </p>
      ) : (
        <div className="overflow-hidden rounded-[10px] border border-border-subtle">
          {(connections.data ?? []).map((conn) => (
            <div
              key={conn.id}
              className="flex items-center justify-between gap-3 border-b border-border-subtle bg-bg-surface px-4 py-3 last:border-b-0"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="truncate text-[13px] font-medium text-text-primary">
                    {conn.repoFullName}
                  </span>
                  <Badge variant={conn.status === 'ACTIVE' ? 'accent' : 'danger'}>
                    {conn.status === 'ACTIVE'
                      ? t('sync.integrations.statusActive')
                      : t('sync.integrations.statusError')}
                  </Badge>
                </div>
                <div className="text-[12px] text-text-muted">
                  {conn.accountLogin} · {conn.branch} ·{' '}
                  {t('sync.integrations.connectedOn', {
                    date: formatDate(conn.createdAt, locale, { dateStyle: 'medium' }),
                  })}
                </div>
              </div>
              {canManage && (
                <Button
                  size="sm"
                  variant="danger-outline"
                  onClick={() => setDisconnectTarget(conn)}
                  disabled={deleteConnection.isPending}
                >
                  {t('sync.integrations.disconnect')}
                </Button>
              )}
            </div>
          ))}
        </div>
      )}

      {disconnectTarget && (
        <ConfirmDialog
          title={t('sync.integrations.disconnectTitle')}
          message={t('sync.integrations.disconnectMessage', {
            repo: disconnectTarget.repoFullName,
          })}
          confirmLabel={t('sync.integrations.disconnect')}
          variant="danger"
          onConfirm={() => void handleDisconnect()}
          onCancel={() => setDisconnectTarget(null)}
        />
      )}
    </>
  );
}
