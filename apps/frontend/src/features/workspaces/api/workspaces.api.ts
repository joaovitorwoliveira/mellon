import type {
  CreateWorkspaceRequest,
  InvitationDto,
  InviteMemberRequest,
  UpdateMemberRoleRequest,
  UpdateWorkspaceRequest,
  WorkspaceDto,
  WorkspaceMemberDto,
} from '@mellon/shared';
import { apiClient } from '@/common/api/client';

export const workspacesApi = {
  list: () => apiClient.get<WorkspaceDto[]>('/workspaces'),
  get: (id: string) => apiClient.get<WorkspaceDto>(`/workspaces/${id}`),
  create: (body: CreateWorkspaceRequest) =>
    apiClient.post<WorkspaceDto>('/workspaces', body),
  update: (id: string, body: UpdateWorkspaceRequest) =>
    apiClient.patch<WorkspaceDto>(`/workspaces/${id}`, body),
  delete: (id: string) => apiClient.delete<void>(`/workspaces/${id}`),

  listMembers: (id: string) =>
    apiClient.get<WorkspaceMemberDto[]>(`/workspaces/${id}/members`),
  removeMember: (workspaceId: string, userId: string) =>
    apiClient.delete<void>(`/workspaces/${workspaceId}/members/${userId}`),
  leave: (workspaceId: string) =>
    apiClient.delete<void>(`/workspaces/${workspaceId}/members/me`),
  updateMemberRole: (
    workspaceId: string,
    userId: string,
    body: UpdateMemberRoleRequest,
  ) =>
    apiClient.patch<void>(`/workspaces/${workspaceId}/members/${userId}`, body),

  invite: (workspaceId: string, body: InviteMemberRequest) =>
    apiClient.post<InvitationDto>(`/workspaces/${workspaceId}/invitations`, body),
  listInvitations: (workspaceId: string) =>
    apiClient.get<InvitationDto[]>(`/workspaces/${workspaceId}/invitations`),
  revokeInvitation: (workspaceId: string, invId: string) =>
    apiClient.delete<void>(`/workspaces/${workspaceId}/invitations/${invId}`),
};

export const invitationsApi = {
  listMine: () => apiClient.get<InvitationDto[]>('/invitations/me'),
  accept: (invId: string) =>
    apiClient.post<InvitationDto>(`/invitations/${invId}/accept`),
  decline: (invId: string) =>
    apiClient.post<InvitationDto>(`/invitations/${invId}/decline`),
};
