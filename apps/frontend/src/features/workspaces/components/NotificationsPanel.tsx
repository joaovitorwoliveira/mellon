import {
  useAcceptInvitation,
  useDeclineInvitation,
  useMyInvitations,
} from '../hooks/use-workspaces';
import { useActiveWorkspace } from '../store/active-workspace.store';

type NotificationsPanelProps = {
  onClose: () => void;
};

export function NotificationsPanel({ onClose }: NotificationsPanelProps) {
  const { data: invitations, isLoading } = useMyInvitations();
  const acceptMutation = useAcceptInvitation();
  const declineMutation = useDeclineInvitation();
  const setActiveWorkspace = useActiveWorkspace((s) => s.setActiveWorkspace);

  const pending = invitations ?? [];

  const handleAccept = async (invId: string) => {
    const result = await acceptMutation.mutateAsync(invId);
    void result;
    onClose();
  };

  const handleDecline = async (invId: string) => {
    await declineMutation.mutateAsync(invId);
  };

  return (
    <div className="absolute bottom-full left-0 right-0 z-50 mb-1 rounded-[10px] border border-border-default bg-bg-surface shadow-[var(--shadow-md)]">
      <div className="flex items-center justify-between border-b border-border-subtle px-3 py-2">
        <span className="text-[12px] font-medium text-text-primary">Invitations</span>
        <button
          onClick={onClose}
          className="rounded-[5px] px-1.5 py-0.5 text-[11px] text-text-muted transition-colors hover:bg-bg-elevated"
        >
          Close
        </button>
      </div>

      <div className="max-h-[280px] overflow-y-auto">
        {isLoading ? (
          <p className="px-3 py-4 text-[12px] text-text-muted">Loading…</p>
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
                  onClick={() => handleDecline(inv.id)}
                  disabled={declineMutation.isPending}
                  className="rounded-[5px] border border-border-default px-2 py-1 text-[11px] text-text-secondary transition-colors hover:text-text-primary disabled:opacity-50"
                >
                  Decline
                </button>
                <button
                  onClick={() => handleAccept(inv.id)}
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
