import type { Invitation, Workspace, WorkspaceRole } from '@prisma/client';

export type InvitationRepositoryContract = {
  create(input: {
    workspaceId: string;
    email: string;
    invitedById: string;
    role: WorkspaceRole;
  }): Promise<Invitation>;
  findById(id: string): Promise<(Invitation & { workspace: Workspace }) | null>;
  findPendingByWorkspaceAndEmail(workspaceId: string, email: string): Promise<Invitation | null>;
  findAllByWorkspace(workspaceId: string): Promise<Invitation[]>;
  findPendingByEmail(email: string): Promise<(Invitation & { workspace: Workspace })[]>;
  countPendingByWorkspace(workspaceId: string): Promise<number>;
  updateStatus(id: string, status: 'ACCEPTED' | 'DECLINED' | 'REVOKED'): Promise<Invitation>;
};
