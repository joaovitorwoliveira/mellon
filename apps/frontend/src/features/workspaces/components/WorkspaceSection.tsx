import { useState } from 'react';

import { isPlanLimitError } from '@/common/api/client';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { Button, Field, FormError } from '@/common/components/ui';
import { toast } from '@/common/store/toast.store';
import { toErrorMessage } from '@/common/utils/error';
import { usePaidPlanInterestDialog } from '@/features/feedback/hooks/use-paid-plan-interest-dialog';
import { useNavigation } from '@/features/explorer/store/navigation.store';

import { useEntitlements } from '../hooks/use-entitlements';
import { useCreateWorkspace, useLeaveWorkspace, useWorkspaces } from '../hooks/use-workspaces';
import { useActiveWorkspace } from '../store/active-workspace.store';
import { workspaceRoleLabel } from '../utils/workspace-role-label';

export function WorkspaceSection() {
  const { activeWorkspace, setActiveWorkspace } = useActiveWorkspace();
  const { data: workspaces } = useWorkspaces();
  const leaveWorkspace = useLeaveWorkspace();
  const createWorkspace = useCreateWorkspace();
  const { personal } = useEntitlements();
  const paidPlanDialog = usePaidPlanInterestDialog();
  const goHome = useNavigation((s) => s.goHome);
  const setPendingStarterReveal = useNavigation((s) => s.setPendingStarterReveal);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createName, setCreateName] = useState('');

  const isOwner = activeWorkspace?.isOwner ?? false;
  const ownedCount = (workspaces ?? []).filter((ws) => ws.isOwner).length;
  const maxOwned = personal.maxOwnedWorkspaces;
  const atCap = ownedCount >= maxOwned;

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

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createName.trim()) return;
    try {
      const workspace = await createWorkspace.mutateAsync({ name: createName.trim() });
      setPendingStarterReveal(true);
      setActiveWorkspace(workspace);
      setCreating(false);
      setCreateName('');
      goHome();
    } catch (err) {
      if (isPlanLimitError(err)) {
        toast.error(err.message);
        return;
      }
      toast.error(toErrorMessage(err) ?? 'Could not create workspace.');
    }
  };

  return (
    <>
      <div className="mb-1 text-[18px] font-semibold tracking-[-0.01em]">Workspace</div>
      <div className="mb-[30px] text-[13px] text-text-secondary">
        See which workspace you are in, switch between workspaces, and manage your membership.
      </div>

      <div className="mb-8">
        <div className="mb-1 text-[13px] font-medium">Your workspaces</div>
        <div className="mb-3 text-[12px] text-text-secondary">
          You own {ownedCount} of {maxOwned} workspaces.
        </div>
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

        <div className="mt-3">
          {creating ? (
            <form onSubmit={handleCreate} className="flex flex-col gap-2">
              <Field
                label="Workspace name"
                type="text"
                value={createName}
                onChange={(e) => setCreateName(e.target.value)}
                placeholder="My team"
                autoFocus
                required
              />
              {createWorkspace.error ? (
                <FormError>{toErrorMessage(createWorkspace.error)}</FormError>
              ) : null}
              <div className="flex gap-2">
                <Button type="submit" size="sm" disabled={createWorkspace.isPending}>
                  {createWorkspace.isPending ? 'Creating…' : 'Create workspace'}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setCreating(false);
                    setCreateName('');
                  }}
                >
                  Cancel
                </Button>
              </div>
            </form>
          ) : atCap ? (
            <div className="text-[12px] text-text-muted">
              <p>You've reached the limit of {maxOwned} workspaces.</p>
              <button
                type="button"
                onClick={() => paidPlanDialog.show('owned workspaces')}
                className="mt-1 text-accent hover:underline"
              >
                Need more?
              </button>
            </div>
          ) : (
            <Button size="sm" variant="secondary" onClick={() => setCreating(true)}>
              Create workspace
            </Button>
          )}
        </div>
      </div>

      {activeWorkspace && !isOwner && (
        <div>
          <div className="mb-3 text-[13px] font-medium">Membership</div>
          <div className="flex items-start justify-between gap-4 rounded-[10px] border border-border-subtle bg-bg-surface px-4 py-3">
            <div className="min-w-0 flex-1 text-[13px] text-text-secondary">
              You are a {workspaceRoleLabel(activeWorkspace.role).toLowerCase()} of{' '}
              <strong className="text-text-primary">{activeWorkspace.name}</strong>. Leaving removes
              your access until you are invited again.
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
      {paidPlanDialog.dialog}
    </>
  );
}
