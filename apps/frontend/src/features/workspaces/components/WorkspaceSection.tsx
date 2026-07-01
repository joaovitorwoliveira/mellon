import { useState } from 'react';

import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { Button } from '@/common/components/ui';
import { toast } from '@/common/store/toast.store';
import { toErrorMessage } from '@/common/utils/error';
import { useNavigation } from '@/features/explorer/store/navigation.store';

import { useLeaveWorkspace, useWorkspaces } from '../hooks/use-workspaces';
import { useActiveWorkspace } from '../store/active-workspace.store';
import { workspaceRoleLabel } from '../utils/workspace-role-label';

export function WorkspaceSection() {
  const { activeWorkspace, setActiveWorkspace } = useActiveWorkspace();
  const { data: workspaces } = useWorkspaces();
  const leaveWorkspace = useLeaveWorkspace();
  const goHome = useNavigation((s) => s.goHome);
  const [leaveOpen, setLeaveOpen] = useState(false);

  const isOwner = activeWorkspace?.isOwner ?? false;

  const handleSwitch = (workspaceId: string) => {
    const target = workspaces?.find((ws) => ws.id === workspaceId);
    if (!target || target.id === activeWorkspace?.id) return;
    setActiveWorkspace(target);
    goHome();
  };

  const confirmLeave = async () => {
    setLeaveOpen(false);
    if (!activeWorkspace) return;
    try {
      await leaveWorkspace.mutateAsync(activeWorkspace.id);
      toast.success(`You left "${activeWorkspace.name}"`);
    } catch (err) {
      toast.error(toErrorMessage(err) ?? 'Could not leave workspace.');
    }
  };

  return (
    <>
      <div className="mb-1 text-[18px] font-semibold tracking-[-0.01em]">Workspace</div>
      <div className="mb-[30px] text-[13px] text-text-secondary">
        See which workspace you are in, switch between workspaces, and manage
        your membership.
      </div>

      <div className="mb-8">
        <div className="mb-3 text-[13px] font-medium">Your workspaces</div>
        <div className="overflow-hidden rounded-[10px] border border-border-subtle">
          {(workspaces ?? []).map((ws) => {
            const isActive = ws.id === activeWorkspace?.id;
            return (
              <div
                key={ws.id}
                className="flex items-center justify-between gap-3 border-b border-border-subtle bg-bg-surface px-4 py-3 last:border-b-0"
              >
                <div className="min-w-0">
                  <div className="truncate text-[13px] font-medium text-text-primary">
                    {ws.name}
                  </div>
                  <div className="text-[12px] text-text-muted">
                    {workspaceRoleLabel(ws.role)}
                    {isActive ? ' · Current' : ''}
                  </div>
                </div>
                {!isActive && (
                  <Button size="sm" variant="secondary" onClick={() => handleSwitch(ws.id)}>
                    Switch
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {activeWorkspace && !isOwner && (
        <div>
          <div className="mb-3 text-[13px] font-medium">Membership</div>
          <div className="flex items-start justify-between gap-4 rounded-[10px] border border-border-subtle bg-bg-surface px-4 py-3">
            <div className="min-w-0 flex-1 text-[13px] text-text-secondary">
              You are a {workspaceRoleLabel(activeWorkspace.role).toLowerCase()} of{' '}
              <strong className="text-text-primary">{activeWorkspace.name}</strong>. Leaving
              removes your access until you are invited again.
            </div>
            <Button
              size="sm"
              variant="danger"
              className="shrink-0 whitespace-nowrap"
              onClick={() => setLeaveOpen(true)}
              disabled={leaveWorkspace.isPending}
            >
              Leave
            </Button>
          </div>
        </div>
      )}

      {leaveOpen && activeWorkspace && (
        <ConfirmDialog
          title="Leave workspace?"
          message={`You will lose access to "${activeWorkspace.name}" until someone invites you again.`}
          confirmLabel="Leave"
          variant="danger"
          onConfirm={() => void confirmLeave()}
          onCancel={() => setLeaveOpen(false)}
        />
      )}
    </>
  );
}
