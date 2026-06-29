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
  }): Promise<Invitation> {
    return this.prisma.invitation.create({
      data: {
        workspaceId: input.workspaceId,
        email: input.email.toLowerCase(),
        invitedById: input.invitedById,
      },
    });
  }

  findById(id: string): Promise<InvitationWithWorkspace | null> {
    return this.prisma.invitation.findUnique({
      where: { id },
      include: { workspace: true },
    });
  }

  findPendingByWorkspaceAndEmail(
    workspaceId: string,
    email: string,
  ): Promise<Invitation | null> {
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

  updateStatus(
    id: string,
    status: 'ACCEPTED' | 'DECLINED' | 'REVOKED',
  ): Promise<Invitation> {
    const respondedAt =
      status === 'ACCEPTED' || status === 'DECLINED' ? new Date() : null;
    return this.prisma.invitation.update({
      where: { id },
      data: { status, ...(respondedAt ? { respondedAt } : {}) },
    });
  }

  async createMembership(workspaceId: string, userId: string): Promise<void> {
    await this.prisma.workspaceMember.create({
      data: { workspaceId, userId },
    });
  }

  findUserByEmail(email: string): Promise<{ id: string } | null> {
    return this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      select: { id: true },
    });
  }

  findMembership(
    workspaceId: string,
    userId: string,
  ): Promise<{ id: string } | null> {
    return this.prisma.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId, userId } },
      select: { id: true },
    });
  }
}
