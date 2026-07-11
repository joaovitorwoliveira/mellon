import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { CreateWorkspaceRequest, InviteMemberRequest, WorkspaceRole } from '@mellon/shared';

import { invitationsApi, workspacesApi } from '../api/workspaces.api';

export const WORKSPACES_KEY = ['workspaces'] as const;
export const MY_INVITATIONS_KEY = ['invitations', 'me'] as const;

export function useWorkspaces() {
  return useQuery({
    queryKey: WORKSPACES_KEY,
    queryFn: workspacesApi.list,
  });
}

export function useMyInvitations() {
  return useQuery({
    queryKey: MY_INVITATIONS_KEY,
    queryFn: invitationsApi.listMine,
    refetchInterval: 60_000,
  });
}

export function useCreateWorkspace() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateWorkspaceRequest) => workspacesApi.create(body),
    onSuccess: () => qc.invalidateQueries({ queryKey: WORKSPACES_KEY }),
  });
}

export function useAcceptInvitation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (invId: string) => invitationsApi.accept(invId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: WORKSPACES_KEY });
      qc.invalidateQueries({ queryKey: MY_INVITATIONS_KEY });
    },
  });
}

export function useDeclineInvitation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (invId: string) => invitationsApi.decline(invId),
    onSuccess: () => qc.invalidateQueries({ queryKey: MY_INVITATIONS_KEY }),
  });
}

export function useInviteMember(workspaceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: InviteMemberRequest) => workspacesApi.invite(workspaceId, body),
    onSuccess: () =>
      qc.invalidateQueries({
        queryKey: ['workspaces', workspaceId, 'invitations'],
      }),
  });
}

export function useRemoveMember(workspaceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => workspacesApi.removeMember(workspaceId, userId),
    onSuccess: () =>
      qc.invalidateQueries({
        queryKey: ['workspaces', workspaceId, 'members'],
      }),
  });
}

export function useLeaveWorkspace() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (workspaceId: string) => workspacesApi.leave(workspaceId),
    onSuccess: () => qc.invalidateQueries({ queryKey: WORKSPACES_KEY }),
  });
}

export function useDeleteWorkspace() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (workspaceId: string) => workspacesApi.delete(workspaceId),
    onSuccess: () => qc.invalidateQueries({ queryKey: WORKSPACES_KEY }),
  });
}

export function useUpdateMemberRole(workspaceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { userId: string; role: WorkspaceRole }) =>
      workspacesApi.updateMemberRole(workspaceId, input.userId, {
        role: input.role,
      }),
    onSuccess: () =>
      qc.invalidateQueries({
        queryKey: ['workspaces', workspaceId, 'members'],
      }),
  });
}

export function useWorkspaceMembers(workspaceId: string) {
  return useQuery({
    queryKey: ['workspaces', workspaceId, 'members'],
    queryFn: () => workspacesApi.listMembers(workspaceId),
  });
}

export function useWorkspaceInvitations(workspaceId: string) {
  return useQuery({
    queryKey: ['workspaces', workspaceId, 'invitations'],
    queryFn: () => workspacesApi.listInvitations(workspaceId),
  });
}

export function useRevokeInvitation(workspaceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (invId: string) => workspacesApi.revokeInvitation(workspaceId, invId),
    onSuccess: () =>
      qc.invalidateQueries({
        queryKey: ['workspaces', workspaceId, 'invitations'],
      }),
  });
}
