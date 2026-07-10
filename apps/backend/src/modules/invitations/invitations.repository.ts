import { Injectable } from '@nestjs/common';
import type { Invitation, Workspace } from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';
import type { InvitationRepositoryContract } from './types';

type InvitationWithWorkspace = Invitation & { workspace: Workspace };

@Injectable()
export class InvitationsRepository implements InvitationRepositoryContract {
  constructor(private readonly prisma: PrismaService) {}

  create(input: {
    workspaceId: string;
    email: string;
    invitedById: string;
    role: import('@prisma/client').WorkspaceRole;
  }): Promise<Invitation> {
    return this.prisma.invitation.create({
      data: {
        workspaceId: input.workspaceId,
        email: input.email.toLowerCase(),
        invitedById: input.invitedById,
        role: input.role,
      },
    });
  }

  findById(id: string): Promise<InvitationWithWorkspace | null> {
    return this.prisma.invitation.findUnique({
      where: { id },
      include: { workspace: true },
    });
  }

  findPendingByWorkspaceAndEmail(workspaceId: string, email: string): Promise<Invitation | null> {
    return this.prisma.invitation.findFirst({
      where: { workspaceId, email: email.toLowerCase(), status: 'PENDING' },
    });
  }

  findAllByWorkspace(workspaceId: string): Promise<Invitation[]> {
    return this.prisma.invitation.findMany({
      where: { workspaceId },
      orderBy: { createdAt: 'desc' },
    });
  }

  findPendingByEmail(email: string): Promise<InvitationWithWorkspace[]> {
    return this.prisma.invitation.findMany({
      where: { email: email.toLowerCase(), status: 'PENDING' },
      include: { workspace: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  countPendingByWorkspace(workspaceId: string): Promise<number> {
    return this.prisma.invitation.count({
      where: { workspaceId, status: 'PENDING' },
    });
  }

  updateStatus(id: string, status: 'ACCEPTED' | 'DECLINED' | 'REVOKED'): Promise<Invitation> {
    const respondedAt = status === 'ACCEPTED' || status === 'DECLINED' ? new Date() : null;
    return this.prisma.invitation.update({
      where: { id },
      data: { status, ...(respondedAt ? { respondedAt } : {}) },
    });
  }
}
