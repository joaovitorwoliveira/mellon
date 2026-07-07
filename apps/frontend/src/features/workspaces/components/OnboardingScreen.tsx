import { useState } from 'react';

import type { InvitationDto } from '@mellon/shared';

import { MellonLogo } from '@/common/components/MellonLogo';
import {
  Badge,
  Button,
  Field,
  FormError,
  InvitationsSkeleton,
  SegmentedControl,
} from '@/common/components/ui';
import { useNavigation } from '@/features/explorer/store/navigation.store';
import { useAppPrefs } from '@/features/prefs/store/app-prefs.store';

import {
  useAcceptInvitation,
  useCreateWorkspace,
  useDeclineInvitation,
  useMyInvitations,
} from '../hooks/use-workspaces';
import { useActiveWorkspace } from '../store/active-workspace.store';
import { invitationRoleLabel } from '../utils/invitation-role';

export function OnboardingScreen() {
  const setActiveWorkspace = useActiveWorkspace((s) => s.setActiveWorkspace);
  const setPendingStarterReveal = useNavigation((s) => s.setPendingStarterReveal);
  const theme = useAppPrefs((s) => s.theme);
  const [name, setName] = useState('');
  const [tab, setTab] = useState<'create' | 'join' | null>(null);

  const { data: invitations, isLoading: loadingInvites } = useMyInvitations();
  const createMutation = useCreateWorkspace();
  const acceptMutation = useAcceptInvitation();
  const declineMutation = useDeclineInvitation();

  const pendingInvites = invitations ?? [];

  const activeTab = pendingInvites.length > 0 ? (tab ?? 'join') : 'create';

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const workspace = await createMutation.mutateAsync({ name: name.trim() });
    setPendingStarterReveal(true);
    setActiveWorkspace(workspace);
  };

  const handleAccept = async (inv: InvitationDto) => {
    await acceptMutation.mutateAsync(inv.id);
  };

  const handleDecline = async (inv: InvitationDto) => {
    await declineMutation.mutateAsync(inv.id);
  };

  return (
    <div className="flex h-screen w-full items-center justify-center bg-bg-base px-4 font-sans text-[13px] text-text-primary">
      <div className="w-full max-w-[400px]">
        <div className="mb-6 text-center">
          <div className="mb-3 inline-flex h-10 w-10 items-center justify-center overflow-hidden rounded-[12px] border border-border-default bg-bg-elevated">
            <MellonLogo size={40} theme={theme} />
          </div>
          <h1 className="text-[18px] font-semibold">Welcome to Mellon</h1>
          <p className="mt-1 text-text-muted">Get started by creating or joining a workspace</p>
        </div>

        {pendingInvites.length > 0 && (
          <SegmentedControl<'create' | 'join'>
            value={activeTab}
            onChange={setTab}
            size="md"
            className="mb-3 flex w-full"
            options={[
              { value: 'create', label: 'Create workspace' },
              {
                value: 'join',
                label: (
                  <>
                    Join workspace
                    <Badge variant="count" className="ml-1.5">
                      {pendingInvites.length}
                    </Badge>
                  </>
                ),
              },
            ]}
          />
        )}

        <div className="rounded-[12px] border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-md)]">
          {activeTab === 'create' ? (
            <form onSubmit={handleCreate}>
              <Field
                label="Workspace name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="My team"
                required
                className="mb-4 bg-bg-elevated"
              />
              {createMutation.error ? (
                <FormError className="mb-3">{(createMutation.error as Error).message}</FormError>
              ) : null}
              <Button type="submit" disabled={createMutation.isPending} className="w-full">
                {createMutation.isPending ? 'Creating…' : 'Create workspace'}
              </Button>
            </form>
          ) : (
            <div>
              {loadingInvites ? (
                <InvitationsSkeleton />
              ) : pendingInvites.length === 0 ? (
                <p className="py-4 text-center text-text-muted">No pending invitations.</p>
              ) : (
                <ul className="space-y-2">
                  {pendingInvites.map((inv) => (
                    <li
                      key={inv.id}
                      className="flex items-center justify-between rounded-[8px] border border-border-subtle bg-bg-elevated px-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-text-primary">
                          {inv.workspaceName}
                        </p>
                        <p className="text-[11px] text-text-muted">{invitationRoleLabel(inv)}</p>
                      </div>
                      <div className="ml-3 flex gap-2">
                        <Button
                          variant="secondary"
                          size="xs"
                          onClick={() => handleDecline(inv)}
                          disabled={declineMutation.isPending}
                        >
                          Decline
                        </Button>
                        <Button
                          size="xs"
                          onClick={() => handleAccept(inv)}
                          disabled={acceptMutation.isPending}
                        >
                          Accept
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {pendingInvites.length === 0 && (
          <p className="mt-4 text-center text-[12px] text-text-muted">
            Ask a workspace owner to invite your email to join.
          </p>
        )}
      </div>
    </div>
  );
}
