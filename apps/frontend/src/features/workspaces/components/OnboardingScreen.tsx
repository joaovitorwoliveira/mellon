import { useState } from 'react';

import type { InvitationDto } from '@mellon/shared';

import {
  useAcceptInvitation,
  useCreateWorkspace,
  useDeclineInvitation,
  useMyInvitations,
} from '../hooks/use-workspaces';
import { useActiveWorkspace } from '../store/active-workspace.store';

export function OnboardingScreen() {
  const setActiveWorkspace = useActiveWorkspace((s) => s.setActiveWorkspace);
  const [name, setName] = useState('');
  const [tab, setTab] = useState<'create' | 'join'>('create');

  const { data: invitations, isLoading: loadingInvites } = useMyInvitations();
  const createMutation = useCreateWorkspace();
  const acceptMutation = useAcceptInvitation();
  const declineMutation = useDeclineInvitation();

  const pendingInvites = invitations ?? [];
  const defaultTab = pendingInvites.length > 0 ? 'join' : 'create';

  const activeTab = pendingInvites.length > 0 ? tab : 'create';

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const workspace = await createMutation.mutateAsync({ name: name.trim() });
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
          <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-[12px] border border-border-default bg-bg-elevated">
            <div className="h-4 w-4 rounded-[4px] bg-accent" />
          </div>
          <h1 className="text-[18px] font-semibold">Welcome to Mellon</h1>
          <p className="mt-1 text-text-muted">Get started by creating or joining a workspace</p>
        </div>

        {pendingInvites.length > 0 && (
          <div className="mb-3 flex rounded-[10px] border border-border-subtle bg-bg-surface p-1">
            <button
              onClick={() => setTab('create')}
              className={`flex-1 rounded-[8px] py-1.5 text-[12.5px] font-medium transition-colors ${
                activeTab === 'create'
                  ? 'bg-bg-elevated text-text-primary shadow-sm'
                  : 'text-text-muted hover:text-text-secondary'
              }`}
            >
              Create workspace
            </button>
            <button
              onClick={() => setTab('join')}
              className={`relative flex-1 rounded-[8px] py-1.5 text-[12.5px] font-medium transition-colors ${
                activeTab === 'join'
                  ? 'bg-bg-elevated text-text-primary shadow-sm'
                  : 'text-text-muted hover:text-text-secondary'
              }`}
            >
              Join workspace
              <span className="ml-1.5 rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-semibold text-accent-fg">
                {pendingInvites.length}
              </span>
            </button>
          </div>
        )}

        <div className="rounded-[12px] border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-md)]">
          {activeTab === 'create' ? (
            <form onSubmit={handleCreate}>
              <label className="mb-4 block">
                <span className="mb-1.5 block text-[12px] text-text-secondary">Workspace name</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="My team"
                  required
                  className="h-9 w-full rounded-[8px] border border-border-default bg-bg-elevated px-3 text-text-primary outline-none transition-colors focus:border-accent-border placeholder:text-text-muted"
                />
              </label>
              {createMutation.error ? (
                <p className="mb-3 text-[12px] text-rose-400" role="alert">
                  {(createMutation.error as Error).message}
                </p>
              ) : null}
              <button
                type="submit"
                disabled={createMutation.isPending}
                className="flex h-9 w-full items-center justify-center rounded-[8px] bg-accent font-medium text-accent-fg transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {createMutation.isPending ? 'Creating…' : 'Create workspace'}
              </button>
            </form>
          ) : (
            <div>
              {loadingInvites ? (
                <p className="py-4 text-center text-text-muted">Loading invitations…</p>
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
                        <p className="text-[11px] text-text-muted">Invited to join as member</p>
                      </div>
                      <div className="ml-3 flex gap-2">
                        <button
                          onClick={() => handleDecline(inv)}
                          disabled={declineMutation.isPending}
                          className="rounded-[6px] border border-border-default px-2.5 py-1 text-[12px] text-text-secondary transition-colors hover:border-border-default hover:text-text-primary"
                        >
                          Decline
                        </button>
                        <button
                          onClick={() => handleAccept(inv)}
                          disabled={acceptMutation.isPending}
                          className="rounded-[6px] bg-accent px-2.5 py-1 text-[12px] font-medium text-accent-fg transition-opacity hover:opacity-90 disabled:opacity-60"
                        >
                          Accept
                        </button>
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
