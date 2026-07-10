import { useState } from 'react';

import type { WorkspaceRole } from '@mellon/shared';

import { Button, Input, MembersSkeleton } from '@/common/components/ui';
import { useErrorMessage } from '@/common/hooks/use-error-message';
import { useTranslation } from '@/common/i18n';
import { toast } from '@/common/store/toast.store';
import { usePaidPlanInterestDialog } from '@/features/feedback/hooks/use-paid-plan-interest-dialog';
import { useEntitlements } from '@/features/workspaces/hooks/use-entitlements';
import { useWorkspaceCanEdit } from '@/features/workspaces/hooks/use-workspace-can-edit';
import { workspaceRoleLabelKey } from '@/features/workspaces/utils/workspace-role-label';

import {
  useInviteMember,
  useRemoveMember,
  useRevokeInvitation,
  useUpdateMemberRole,
  useWorkspaceInvitations,
  useWorkspaceMembers,
} from '../hooks/use-workspaces';
import { useActiveWorkspace } from '../store/active-workspace.store';

export function MembersSection() {
  const { t } = useTranslation();
  const errorMessage = useErrorMessage();
  const activeWorkspace = useActiveWorkspace((s) => s.activeWorkspace);
  const canEdit = useWorkspaceCanEdit();
  const { workspace } = useEntitlements();
  const paidPlanDialog = usePaidPlanInterestDialog();
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<WorkspaceRole>('MEMBER');

  const workspaceId = activeWorkspace?.id ?? '';
  const canManage = (activeWorkspace?.isOwner ?? false) && canEdit;

  const { data: members, isLoading: loadingMembers } = useWorkspaceMembers(workspaceId);
  const { data: invitations, isLoading: loadingInvitations } = useWorkspaceInvitations(workspaceId);
  const removeMutation = useRemoveMember(workspaceId);
  const inviteMutation = useInviteMember(workspaceId);
  const revokeMutation = useRevokeInvitation(workspaceId);
  const updateRoleMutation = useUpdateMemberRole(workspaceId);

  const pendingInvitations = (invitations ?? []).filter((i) => i.status === 'PENDING');
  const memberSlotsUsed = (members?.length ?? 0) + pendingInvitations.length;
  const maxMembers = workspace.maxMembersPerWorkspace;
  const atMemberCap = memberSlotsUsed >= maxMembers;

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim() || atMemberCap) return;
    try {
      const invitation = await inviteMutation.mutateAsync({
        email: inviteEmail.trim(),
        role: inviteRole,
      });
      setInviteEmail('');
      if (invitation.emailDelivered === false) {
        toast.error(t('workspaces.members.deliveryFailed'));
      } else {
        toast.success(t('workspaces.members.inviteSent'));
      }
    } catch (err) {
      toast.error(errorMessage(err) ?? t('workspaces.members.inviteFailed'));
    }
  };

  const handleRemove = async (userId: string) => {
    try {
      await removeMutation.mutateAsync(userId);
    } catch (err) {
      toast.error(errorMessage(err) ?? t('workspaces.members.removeFailed'));
    }
  };

  const handleRoleChange = async (userId: string, role: WorkspaceRole) => {
    try {
      await updateRoleMutation.mutateAsync({ userId, role });
      toast.success(t('workspaces.members.roleUpdated'));
    } catch (err) {
      toast.error(errorMessage(err) ?? t('workspaces.members.roleUpdateFailed'));
    }
  };

  const handleRevoke = async (invId: string) => {
    try {
      await revokeMutation.mutateAsync(invId);
    } catch (err) {
      toast.error(errorMessage(err) ?? t('workspaces.members.revokeFailed'));
    }
  };

  return (
    <>
      <div className="mb-1 text-[18px] font-semibold tracking-[-0.01em]">
        {t('workspaces.members.title')}
      </div>
      <div className="mb-[30px] text-[13px] text-text-secondary">
        {t('workspaces.members.descriptionPrefix')} <strong>{activeWorkspace?.name}</strong>.
      </div>

      {canManage && (
        <div className="mb-8">
          <div className="mb-1 text-[13px] font-medium">
            {t('workspaces.members.inviteByEmail')}
          </div>
          <div className="mb-3 text-[12px] text-text-secondary">
            {t('workspaces.members.slotsUsed', { count: memberSlotsUsed, max: maxMembers })}
          </div>
          <form onSubmit={handleInvite} className="flex flex-col gap-3">
            <div className="flex gap-2">
              <Input
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder={t('workspaces.members.emailPlaceholder')}
                required
                disabled={atMemberCap}
                className="flex-1"
              />
              <Button
                type="submit"
                variant="accent-subtle"
                disabled={inviteMutation.isPending || atMemberCap}
                className="self-end"
              >
                {inviteMutation.isPending
                  ? t('workspaces.members.sending')
                  : t('workspaces.members.sendInvite')}
              </Button>
            </div>
            <div className="flex gap-2">
              {(['MEMBER', 'GUEST'] as const).map((role) => (
                <Button
                  key={role}
                  type="button"
                  size="sm"
                  variant={inviteRole === role ? 'secondary' : 'ghost'}
                  onClick={() => setInviteRole(role)}
                  disabled={atMemberCap}
                >
                  {t(workspaceRoleLabelKey(role))}
                </Button>
              ))}
            </div>
            <p className="text-[11px] text-text-muted">
              {inviteRole === 'GUEST'
                ? t('workspaces.members.guestHint')
                : t('workspaces.members.memberHint')}
            </p>
            {atMemberCap && (
              <div className="text-[12px] text-text-muted">
                <p>{t('workspaces.members.limitReached')}</p>
                <button
                  type="button"
                  onClick={() => paidPlanDialog.show('workspace members')}
                  className="mt-1 text-accent hover:underline"
                >
                  {t('explorer.tree.needMore')}
                </button>
              </div>
            )}
          </form>
        </div>
      )}

      <div className="mb-8">
        <div className="mb-3 text-[13px] font-medium">
          {t('workspaces.members.title')}
          {members ? ` (${members.length})` : ''}
        </div>
        {loadingMembers ? (
          <MembersSkeleton />
        ) : (members ?? []).length === 0 ? (
          <p className="rounded-[10px] border border-border-subtle bg-bg-surface px-4 py-6 text-center text-[12.5px] text-text-muted">
            {t('workspaces.members.noneYet')}
          </p>
        ) : (
          <div className="overflow-hidden rounded-[10px] border border-border-subtle">
            {(members ?? []).map((member) => (
              <div
                key={member.id}
                className="flex items-center justify-between border-b border-border-subtle bg-bg-surface px-4 py-2.5 last:border-0"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-7 w-7 items-center justify-center rounded-full border border-border-default bg-bg-elevated text-[11px] font-semibold text-text-secondary">
                    {member.email[0]?.toUpperCase()}
                  </div>
                  <div>
                    <p className="text-[13px] text-text-primary">{member.email}</p>
                    <p className="text-[11px] text-text-muted">
                      {t(workspaceRoleLabelKey(member.role))}
                    </p>
                  </div>
                </div>
                {canManage && !member.isOwner && (
                  <div className="flex items-center gap-2">
                    <div className="flex overflow-hidden rounded-[7px] border border-border-default">
                      {(['MEMBER', 'GUEST'] as const).map((role) => (
                        <button
                          key={role}
                          type="button"
                          disabled={updateRoleMutation.isPending || member.role === role}
                          onClick={() => void handleRoleChange(member.userId, role)}
                          className={`cursor-pointer border-none px-2.5 py-1 text-[11px] font-medium transition-colors disabled:cursor-default ${
                            member.role === role
                              ? 'bg-bg-elevated text-text-primary'
                              : 'bg-transparent text-text-muted hover:text-text-secondary'
                          }`}
                        >
                          {t(workspaceRoleLabelKey(role))}
                        </button>
                      ))}
                    </div>
                    <Button
                      variant="danger-outline"
                      size="xs"
                      onClick={() => void handleRemove(member.userId)}
                      disabled={removeMutation.isPending}
                    >
                      {t('workspaces.members.remove')}
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {canManage && !loadingInvitations && pendingInvitations.length > 0 && (
        <div>
          <div className="mb-3 text-[13px] font-medium">
            {t('workspaces.members.pendingInvitations')}
          </div>
          <div className="overflow-hidden rounded-[10px] border border-border-subtle">
            {pendingInvitations.map((inv) => (
              <div
                key={inv.id}
                className="flex items-center justify-between border-b border-border-subtle bg-bg-surface px-4 py-2.5 last:border-0"
              >
                <div>
                  <p className="text-[13px] text-text-secondary">{inv.email}</p>
                  <p className="text-[11px] text-text-muted">
                    {t(workspaceRoleLabelKey(inv.role))}
                  </p>
                </div>
                <Button
                  variant="danger-outline"
                  size="xs"
                  onClick={() => void handleRevoke(inv.id)}
                  disabled={revokeMutation.isPending}
                >
                  {t('workspaces.members.revoke')}
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}
      {paidPlanDialog.dialog}
    </>
  );
}
