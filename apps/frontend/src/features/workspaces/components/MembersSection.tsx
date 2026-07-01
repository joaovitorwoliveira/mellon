import { useState } from 'react';

import { Button, Input, MembersSkeleton } from '@/common/components/ui';
import { toast } from '@/common/store/toast.store';
import { toErrorMessage } from '@/common/utils/error';

import {
  useInviteMember,
  useRemoveMember,
  useRevokeInvitation,
  useWorkspaceInvitations,
  useWorkspaceMembers,
} from '../hooks/use-workspaces';
import { useActiveWorkspace } from '../store/active-workspace.store';

export function MembersSection() {
  const activeWorkspace = useActiveWorkspace((s) => s.activeWorkspace);
  const [inviteEmail, setInviteEmail] = useState('');

  const workspaceId = activeWorkspace?.id ?? '';
  const isOwner = activeWorkspace?.isOwner ?? false;

  const { data: members, isLoading: loadingMembers } = useWorkspaceMembers(workspaceId);
  const { data: invitations, isLoading: loadingInvitations } = useWorkspaceInvitations(workspaceId);
  const removeMutation = useRemoveMember(workspaceId);
  const inviteMutation = useInviteMember(workspaceId);
  const revokeMutation = useRevokeInvitation(workspaceId);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    try {
      await inviteMutation.mutateAsync({ email: inviteEmail.trim() });
      setInviteEmail('');
      toast.success('Invitation sent');
    } catch (err) {
      toast.error(toErrorMessage(err) ?? 'Could not send invitation.');
    }
  };

  const handleRemove = async (userId: string) => {
    try {
      await removeMutation.mutateAsync(userId);
    } catch (err) {
      toast.error(toErrorMessage(err) ?? 'Could not remove member.');
    }
  };

  const handleRevoke = async (invId: string) => {
    try {
      await revokeMutation.mutateAsync(invId);
    } catch (err) {
      toast.error(toErrorMessage(err) ?? 'Could not revoke invitation.');
    }
  };

  const pendingInvitations = (invitations ?? []).filter((i) => i.status === 'PENDING');

  return (
    <>
      <div className="mb-1 text-[18px] font-semibold tracking-[-0.01em]">Members</div>
      <div className="mb-[30px] text-[13px] text-text-secondary">
        Manage who has access to <strong>{activeWorkspace?.name}</strong>.
      </div>

      {isOwner && (
        <div className="mb-8">
          <div className="mb-3 text-[13px] font-medium">Invite by email</div>
          <form onSubmit={handleInvite} className="flex gap-2">
            <Input
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="colleague@company.com"
              required
              className="flex-1"
            />
            <Button
              type="submit"
              variant="accent-subtle"
              disabled={inviteMutation.isPending}
              className="self-end"
            >
              {inviteMutation.isPending ? 'Sending…' : 'Send invite'}
            </Button>
          </form>
        </div>
      )}

      <div className="mb-8">
        <div className="mb-3 text-[13px] font-medium">
          Members{members ? ` (${members.length})` : ''}
        </div>
        {loadingMembers ? (
          <MembersSkeleton />
        ) : (members ?? []).length === 0 ? (
          <p className="rounded-[10px] border border-border-subtle bg-bg-surface px-4 py-6 text-center text-[12.5px] text-text-muted">
            No members yet.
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
                    {member.isOwner && <p className="text-[11px] text-text-muted">Owner</p>}
                  </div>
                </div>
                {isOwner && !member.isOwner && (
                  <Button
                    variant="danger-outline"
                    size="xs"
                    onClick={() => void handleRemove(member.userId)}
                    disabled={removeMutation.isPending}
                  >
                    Remove
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {isOwner && !loadingInvitations && pendingInvitations.length > 0 && (
        <div>
          <div className="mb-3 text-[13px] font-medium">Pending invitations</div>
          <div className="overflow-hidden rounded-[10px] border border-border-subtle">
            {pendingInvitations.map((inv) => (
              <div
                key={inv.id}
                className="flex items-center justify-between border-b border-border-subtle bg-bg-surface px-4 py-2.5 last:border-0"
              >
                <p className="text-[13px] text-text-secondary">{inv.email}</p>
                <Button
                  variant="danger-outline"
                  size="xs"
                  onClick={() => void handleRevoke(inv.id)}
                  disabled={revokeMutation.isPending}
                >
                  Revoke
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
