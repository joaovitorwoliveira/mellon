import { Injectable } from '@nestjs/common';
import type { Invitation, Workspace, WorkspaceMember, WorkspaceRole } from '@prisma/client';

import type { Locale } from '@mellon/shared';

import { PrismaService } from '../../prisma/prisma.service';
import { applyWorkspaceStarterKit } from './core/starter-kit/apply-workspace-starter-kit';
import type { WorkspaceRepositoryContract } from './types';

type MemberWithUser = WorkspaceMember & {
  user: { id: string; email: string };
};

type WorkspaceWithMemberRole = Workspace & { memberRole: WorkspaceRole };

@Injectable()
export class WorkspacesRepository implements WorkspaceRepositoryContract {
  constructor(private readonly prisma: PrismaService) {}

  async createWithOwner(input: {
    name: string;
    ownerId: string;
    locale?: Locale;
  }): Promise<Workspace> {
    return this.prisma.$transaction(async (tx) => {
      const workspace = await tx.workspace.create({
        data: { name: input.name, ownerId: input.ownerId },
      });
      await tx.workspaceMember.create({
        data: {
          workspaceId: workspace.id,
          userId: input.ownerId,
          role: 'OWNER',
        },
      });
      await applyWorkspaceStarterKit(tx, {
        workspaceId: workspace.id,
        createdById: input.ownerId,
        locale: input.locale,
      });
      return workspace;
    });
  }

  countOwnedByUser(userId: string): Promise<number> {
    return this.prisma.workspace.count({ where: { ownerId: userId } });
  }

  countMembers(workspaceId: string): Promise<number> {
    return this.prisma.workspaceMember.count({ where: { workspaceId } });
  }

  findById(id: string): Promise<Workspace | null> {
    return this.prisma.workspace.findUnique({ where: { id } });
  }

  async findAllByUserId(userId: string): Promise<WorkspaceWithMemberRole[]> {
    const rows = await this.prisma.workspace.findMany({
      where: { members: { some: { userId } } },
      include: {
        members: {
          where: { userId },
          select: { role: true },
          take: 1,
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    return rows.map(({ members, ...workspace }) => {
      const membership = members[0];
      if (!membership) {
        throw new Error(
          `Workspace ${workspace.id} matched membership filter for user ${userId} but returned no membership row`,
        );
      }
      return { ...workspace, memberRole: membership.role };
    });
  }

  update(id: string, data: { name: string }): Promise<Workspace> {
    return this.prisma.workspace.update({ where: { id }, data });
  }

  async delete(id: string): Promise<void> {
    await this.prisma.workspace.delete({ where: { id } });
  }

  findMembers(workspaceId: string): Promise<MemberWithUser[]> {
    return this.prisma.workspaceMember.findMany({
      where: { workspaceId },
      include: { user: { select: { id: true, email: true } } },
      orderBy: { createdAt: 'asc' },
    });
  }

  findMembership(
    workspaceId: string,
    userId: string,
  ): Promise<{ id: string; role: WorkspaceRole } | null> {
    return this.prisma.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId, userId } },
      select: { id: true, role: true },
    });
  }

  async addMember(
    workspaceId: string,
    userId: string,
    role: WorkspaceRole = 'MEMBER',
  ): Promise<void> {
    await this.prisma.workspaceMember.create({
      data: { workspaceId, userId, role },
    });
  }

  async removeMember(workspaceId: string, userId: string): Promise<void> {
    await this.prisma.workspaceMember.delete({
      where: { workspaceId_userId: { workspaceId, userId } },
    });
  }

  async updateMemberRole(workspaceId: string, userId: string, role: WorkspaceRole): Promise<void> {
    await this.prisma.workspaceMember.update({
      where: { workspaceId_userId: { workspaceId, userId } },
      data: { role },
    });
  }

  findPendingInvitationByEmail(workspaceId: string, email: string): Promise<Invitation | null> {
    return this.prisma.invitation.findFirst({
      where: { workspaceId, email, status: 'PENDING' },
    });
  }
}
