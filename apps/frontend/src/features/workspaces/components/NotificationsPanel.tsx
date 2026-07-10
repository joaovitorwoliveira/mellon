import type { RefObject } from 'react';

import { CloseIcon } from '@/common/components/icons';
import { Button, IconButton, Skeleton } from '@/common/components/ui';
import { useErrorMessage } from '@/common/hooks/use-error-message';
import { useTranslation } from '@/common/i18n';
import { toast } from '@/common/store/toast.store';

import {
  useAcceptInvitation,
  useDeclineInvitation,
  useMyInvitations,
} from '../hooks/use-workspaces';
import { invitationRoleLabelKey } from '../utils/invitation-role';

type NotificationsPanelProps = {
  panelRef: RefObject<HTMLDivElement | null>;
  onClose: () => void;
  placement?: 'above' | 'right';
};

export function NotificationsPanel({
  panelRef,
  onClose,
  placement = 'above',
}: NotificationsPanelProps) {
  const { t } = useTranslation();
  const errorMessage = useErrorMessage();
  const { data: invitations, isLoading } = useMyInvitations();
  const acceptMutation = useAcceptInvitation();
  const declineMutation = useDeclineInvitation();

  const pending = invitations ?? [];

  const handleAccept = async (invId: string) => {
    try {
      await acceptMutation.mutateAsync(invId);
      onClose();
    } catch (err) {
      toast.error(errorMessage(err) ?? t('workspaces.invitation.acceptFailed'));
    }
  };

  const handleDecline = async (invId: string) => {
    try {
      await declineMutation.mutateAsync(invId);
    } catch (err) {
      toast.error(errorMessage(err) ?? t('workspaces.invitation.declineFailed'));
    }
  };

  const panelClass =
    placement === 'right'
      ? 'absolute bottom-0 left-[calc(100%+8px)] z-50 w-[min(300px,calc(100vw-48px))] rounded-[10px] border border-border-default bg-bg-surface shadow-[var(--shadow-md)]'
      : 'absolute bottom-[calc(100%+14px)] left-[-20px] z-50 w-[min(300px,calc(100vw-48px))] rounded-[10px] border border-border-default bg-bg-surface shadow-[var(--shadow-md)]';

  return (
    <div ref={panelRef} className={panelClass}>
      <div className="flex items-center justify-between border-b border-border-subtle px-3 py-2">
        <span className="text-[12px] font-medium text-text-primary">
          {t('workspaces.invitation.title')}
        </span>
        <IconButton
          type="button"
          onClick={onClose}
          aria-label={t('common.actions.close')}
          tooltip={t('common.actions.close')}
          className="h-[22px] w-[22px]"
        >
          <CloseIcon size={13} />
        </IconButton>
      </div>

      <div className="max-h-[280px] overflow-y-auto">
        {isLoading ? (
          <div className="flex flex-col gap-2 p-3">
            {Array.from({ length: 2 }, (_, i) => (
              <div key={i} className="flex items-center gap-2">
                <Skeleton className="h-[13px] flex-1" />
                <Skeleton className="h-6 w-14" />
              </div>
            ))}
          </div>
        ) : pending.length === 0 ? (
          <p className="px-3 py-4 text-[12px] text-text-muted">
            {t('workspaces.invitation.noneYet')}
          </p>
        ) : (
          pending.map((inv) => (
            <div
              key={inv.id}
              className="flex items-center gap-2 border-b border-border-subtle px-3 py-2.5 last:border-0"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12.5px] font-medium text-text-primary">
                  {inv.workspaceName}
                </p>
                <p className="text-[11px] text-text-muted">{t(invitationRoleLabelKey(inv))}</p>
              </div>
              <div className="flex gap-1.5">
                <Button
                  variant="secondary"
                  size="xs"
                  onClick={() => void handleDecline(inv.id)}
                  disabled={declineMutation.isPending}
                >
                  {t('workspaces.invitation.decline')}
                </Button>
                <Button
                  size="xs"
                  onClick={() => void handleAccept(inv.id)}
                  disabled={acceptMutation.isPending}
                >
                  {t('workspaces.invitation.accept')}
                </Button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
