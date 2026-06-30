import type { RefObject } from 'react';

import { CloseIcon } from '@/common/components/icons';
import { Skeleton } from '@/common/components/ui/Skeleton';
import { IconButton } from '@/common/components/ui/primitives';
import { toast } from '@/common/store/toast.store';
import { toErrorMessage } from '@/common/utils/error';

import {
  useAcceptInvitation,
  useDeclineInvitation,
  useMyInvitations,
} from '../hooks/use-workspaces';

type NotificationsPanelProps = {
  panelRef: RefObject<HTMLDivElement | null>;
  onClose: () => void;
};

export function NotificationsPanel({ panelRef, onClose }: NotificationsPanelProps) {
  const { data: invitations, isLoading } = useMyInvitations();
  const acceptMutation = useAcceptInvitation();
  const declineMutation = useDeclineInvitation();

  const pending = invitations ?? [];

  const handleAccept = async (invId: string) => {
    try {
      await acceptMutation.mutateAsync(invId);
      onClose();
    } catch (err) {
      toast.error(toErrorMessage(err) ?? 'Could not accept invitation.');
    }
  };

  const handleDecline = async (invId: string) => {
    try {
      await declineMutation.mutateAsync(invId);
    } catch (err) {
      toast.error(toErrorMessage(err) ?? 'Could not decline invitation.');
    }
  };

  return (
    <div
      ref={panelRef}
      className="absolute bottom-[calc(100%+14px)] left-[-20px] z-50 w-[min(300px,calc(100vw-48px))] rounded-[10px] border border-border-default bg-bg-surface shadow-[var(--shadow-md)]"
    >
      <div className="flex items-center justify-between border-b border-border-subtle px-3 py-2">
        <span className="text-[12px] font-medium text-text-primary">Invitations</span>
        <IconButton
          type="button"
          onClick={onClose}
          aria-label="Close"
          tooltip="Close"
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
          <p className="px-3 py-4 text-[12px] text-text-muted">No pending invitations.</p>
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
                <p className="text-[11px] text-text-muted">Workspace invitation</p>
              </div>
              <div className="flex gap-1.5">
                <button
                  onClick={() => void handleDecline(inv.id)}
                  disabled={declineMutation.isPending}
                  className="rounded-[5px] border border-border-default px-2 py-1 text-[11px] text-text-secondary transition-colors hover:text-text-primary disabled:opacity-50"
                >
                  Decline
                </button>
                <button
                  onClick={() => void handleAccept(inv.id)}
                  disabled={acceptMutation.isPending}
                  className="rounded-[5px] bg-accent px-2 py-1 text-[11px] font-medium text-accent-fg transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                  Accept
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
