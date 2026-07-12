import type { DivergenceKind } from '@mellon/shared';

import { GithubIcon } from '@/common/components/icons';
import { Badge, Button } from '@/common/components/ui';
import { useErrorMessage } from '@/common/hooks/use-error-message';
import { useTranslation } from '@/common/i18n';
import { toast } from '@/common/store/toast.store';
import { useWorkspaceCanEdit } from '@/features/workspaces/hooks/use-workspace-can-edit';

import {
  useKeepSyncedFile,
  usePullSyncedFile,
  useRestoreSyncedFile,
  useWritebackSyncedFile,
} from '../hooks/use-github-sync';
import { useFileWritebackPr } from '../hooks/use-sync-badge-sets';

type SyncedFileBannerProps = {
  fileId: string;
  divergence: DivergenceKind;
};

const WRITEBACKABLE_DIVERGENCES: ReadonlySet<DivergenceKind> = new Set([
  'edited',
  'added',
  'deleted',
]);

export function SyncedFileBanner({ fileId, divergence }: SyncedFileBannerProps) {
  const { t } = useTranslation();
  const errorMessage = useErrorMessage();
  const canEdit = useWorkspaceCanEdit();
  const pull = usePullSyncedFile();
  const keep = useKeepSyncedFile();
  const restore = useRestoreSyncedFile();
  const writeback = useWritebackSyncedFile();
  const writebackPr = useFileWritebackPr(fileId);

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

  const handleWriteback = async () => {
    try {
      const pr = await writeback.mutateAsync(fileId);
      toast.success(t('sync.writeback.openPrSuccess', { number: pr.number }));
    } catch (err) {
      toast.error(errorMessage(err) ?? t('sync.writeback.openPrFailed'));
    }
  };

  const canOpenPr = canEdit && writebackPr === null && WRITEBACKABLE_DIVERGENCES.has(divergence);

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
      <div className="flex shrink-0 items-center gap-2">
        {divergence === 'behind' && canEdit && (
          <>
            <Button
              variant="secondary"
              size="xs"
              onClick={() => void handleKeep()}
              disabled={keep.isPending}
            >
              {keep.isPending
                ? t('sync.divergence.keepConfirming')
                : t('sync.divergence.keepAction')}
            </Button>
            <Button
              variant="primary"
              size="xs"
              onClick={() => void handlePull()}
              disabled={pull.isPending}
            >
              {pull.isPending
                ? t('sync.divergence.pullConfirming')
                : t('sync.divergence.pullAction')}
            </Button>
          </>
        )}
        {divergence === 'deleted' && canEdit && (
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
        )}
        {canOpenPr && (
          <Button
            variant="secondary"
            size="xs"
            onClick={() => void handleWriteback()}
            disabled={writeback.isPending}
          >
            {writeback.isPending
              ? t('sync.writeback.openPrConfirming')
              : t('sync.writeback.openPrAction')}
          </Button>
        )}
        {writebackPr && (
          <a
            href={writebackPr.htmlUrl}
            target="_blank"
            rel="noreferrer"
            title={t('sync.writeback.viewPr')}
          >
            <Badge variant="accent">
              {t('sync.writeback.alreadyInPr', { number: writebackPr.number })}
            </Badge>
          </a>
        )}
      </div>
    </div>
  );
}
