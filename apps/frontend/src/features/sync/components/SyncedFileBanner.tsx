import type { DivergenceKind } from '@mellon/shared';

import { GithubIcon } from '@/common/components/icons';
import { Button } from '@/common/components/ui';
import { useErrorMessage } from '@/common/hooks/use-error-message';
import { useTranslation } from '@/common/i18n';
import { toast } from '@/common/store/toast.store';
import { useWorkspaceCanEdit } from '@/features/workspaces/hooks/use-workspace-can-edit';

import {
  useKeepSyncedFile,
  usePullSyncedFile,
  useRestoreSyncedFile,
} from '../hooks/use-github-sync';

type SyncedFileBannerProps = {
  fileId: string;
  divergence: DivergenceKind;
};

export function SyncedFileBanner({ fileId, divergence }: SyncedFileBannerProps) {
  const { t } = useTranslation();
  const errorMessage = useErrorMessage();
  const canEdit = useWorkspaceCanEdit();
  const pull = usePullSyncedFile();
  const keep = useKeepSyncedFile();
  const restore = useRestoreSyncedFile();

  const handlePull = async () => {
    try {
      await pull.mutateAsync(fileId);
    } catch (err) {
      toast.error(errorMessage(err) ?? t('sync.divergence.pullFailed'));
    }
  };

  const handleKeep = async () => {
    try {
      await keep.mutateAsync(fileId);
    } catch (err) {
      toast.error(errorMessage(err) ?? t('sync.divergence.keepFailed'));
    }
  };

  const handleRestore = async () => {
    try {
      await restore.mutateAsync(fileId);
    } catch (err) {
      toast.error(errorMessage(err) ?? t('sync.divergence.restoreFailed'));
    }
  };

  const message =
    divergence === 'edited'
      ? t('sync.divergence.edited')
      : divergence === 'added'
        ? t('sync.divergence.added')
        : divergence === 'behind'
          ? t('sync.divergence.behind')
          : divergence === 'deleted'
            ? t('sync.divergence.deleted')
            : t('editors.synced.banner');

  return (
    <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border-subtle bg-bg-elevated px-4 py-1.5 text-[12px] text-text-muted">
      <div className="flex min-w-0 items-center gap-2">
        <GithubIcon size={13} className="flex-none" />
        <span className="truncate">{message}</span>
      </div>
      {divergence === 'behind' && canEdit && (
        <div className="flex shrink-0 items-center gap-2">
          <Button
            variant="secondary"
            size="xs"
            onClick={() => void handleKeep()}
            disabled={keep.isPending}
          >
            {keep.isPending ? t('sync.divergence.keepConfirming') : t('sync.divergence.keepAction')}
          </Button>
          <Button
            variant="primary"
            size="xs"
            onClick={() => void handlePull()}
            disabled={pull.isPending}
          >
            {pull.isPending ? t('sync.divergence.pullConfirming') : t('sync.divergence.pullAction')}
          </Button>
        </div>
      )}
      {divergence === 'deleted' && canEdit && (
        <div className="flex shrink-0 items-center gap-2">
          <Button
            variant="primary"
            size="xs"
            onClick={() => void handleRestore()}
            disabled={restore.isPending}
          >
            {restore.isPending
              ? t('sync.divergence.restoreConfirming')
              : t('sync.divergence.restoreAction')}
          </Button>
        </div>
      )}
    </div>
  );
}
