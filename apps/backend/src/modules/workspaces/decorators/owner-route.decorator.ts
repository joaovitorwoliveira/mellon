import { applyDecorators, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { RequireOwnerGuard } from '../guards/require-owner.guard';
import { WorkspaceMemberGuard } from '../guards/workspace-member.guard';

export const OwnerRoute = () =>
  applyDecorators(
    UseGuards(JwtAuthGuard, WorkspaceMemberGuard, RequireOwnerGuard),
  );
