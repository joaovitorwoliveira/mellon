import { useEffect, useRef, useState } from 'react';

import { Button, Field, FormError, MenuItem, QueryError, Skeleton } from '@/common/components/ui';
import { useErrorMessage } from '@/common/hooks/use-error-message';
import { useFocusTrap } from '@/common/hooks/use-focus-trap';
import { useShortcut } from '@/common/hooks/use-shortcut';
import { useTranslation } from '@/common/i18n';
import { toast } from '@/common/store/toast.store';

import { useCreateSyncedFolderBinding, useRepoConnections } from '../hooks/use-github-sync';

type SyncFolderDialogProps = {
  folderId: string;
  folderName: string;
  onClose: () => void;
};

export function SyncFolderDialog({ folderId, folderName, onClose }: SyncFolderDialogProps) {
  const { t } = useTranslation();
  const errorMessage = useErrorMessage();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [selectedConnectionId, setSelectedConnectionId] = useState<string | null>(null);
  const [repoPath, setRepoPath] = useState('');

  const connections = useRepoConnections();
  const createBinding = useCreateSyncedFolderBinding();

  useFocusTrap(dialogRef, true);
  useShortcut('escape', onClose);

  useEffect(() => {
    if (selectedConnectionId || !connections.data || connections.data.length !== 1) return;
    const only = connections.data[0];
    if (only) setSelectedConnectionId(only.id);
  }, [connections.data, selectedConnectionId]);

  const canSubmit = !!selectedConnectionId && !createBinding.isPending;

  const handleSubmit = async () => {
    if (!selectedConnectionId) return;
    try {
      const result = await createBinding.mutateAsync({
        repoConnectionId: selectedConnectionId,
        folderId,
        repoPath: repoPath.trim(),
      });
      toast.success(
        t('sync.binding.importSummary', {
          filesImported: result.import.filesImported,
          foldersCreated: result.import.foldersCreated,
          filesSkipped: result.import.filesSkipped,
        }),
      );
      onClose();
    } catch (err) {
      toast.error(errorMessage(err) ?? t('sync.binding.createFailed'));
    }
  };

  return (
    <div
      role="presentation"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(0,0,0,0.46)] backdrop-blur-[3px]"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sync-folder-dialog-title"
        onClick={(e) => e.stopPropagation()}
        className="w-[440px] max-w-[92vw] rounded-[13px] border border-border-default bg-bg-overlay p-6 shadow-[var(--shadow-md)]"
      >
        <div
          id="sync-folder-dialog-title"
          className="mb-2 text-[15px] font-semibold tracking-[-0.01em] text-text-primary"
        >
          {t('sync.binding.dialogTitle')}
        </div>
        <p className="mb-4 text-[13px] leading-relaxed text-text-secondary">
          {t('sync.binding.dialogDescription', { folder: folderName })}
        </p>

        <div className="mb-4">
          <div className="mb-1.5 text-[11px] font-medium text-text-secondary">
            {t('sync.binding.connectionLabel')}
          </div>
          {connections.isLoading ? (
            <Skeleton className="h-8 w-full" />
          ) : connections.isError ? (
            <QueryError
              message={errorMessage(connections.error) ?? t('sync.integrations.loadFailed')}
              onRetry={() => void connections.refetch()}
            />
          ) : (connections.data ?? []).length === 0 ? (
            <p className="text-[12px] text-text-muted">{t('sync.binding.noConnections')}</p>
          ) : (
            <div className="max-h-[160px] overflow-y-auto rounded-[8px] border border-border-default bg-bg-surface">
              {(connections.data ?? []).map((conn) => (
                <MenuItem
                  key={conn.id}
                  onClick={() => setSelectedConnectionId(conn.id)}
                  className={
                    selectedConnectionId === conn.id ? 'bg-bg-elevated text-text-primary' : ''
                  }
                >
                  {conn.repoFullName}@{conn.branch}
                </MenuItem>
              ))}
            </div>
          )}
        </div>

        <Field
          label={t('sync.binding.repoPathLabel')}
          value={repoPath}
          onChange={(e) => setRepoPath(e.target.value)}
          placeholder={t('sync.binding.repoPathPlaceholder')}
          disabled={createBinding.isPending}
        />
        <p className="mb-4 mt-1.5 text-[11px] text-text-muted">{t('sync.binding.repoPathHint')}</p>

        {createBinding.isError && (
          <FormError className="mb-3">
            {errorMessage(createBinding.error) ?? t('sync.binding.createFailed')}
          </FormError>
        )}

        <div className="flex justify-end gap-2">
          <Button
            variant="secondary"
            size="lg"
            onClick={onClose}
            disabled={createBinding.isPending}
          >
            {t('sync.binding.cancel')}
          </Button>
          <Button size="lg" onClick={() => void handleSubmit()} disabled={!canSubmit}>
            {createBinding.isPending ? t('sync.binding.importing') : t('sync.binding.submit')}
          </Button>
        </div>
      </div>
    </div>
  );
}
