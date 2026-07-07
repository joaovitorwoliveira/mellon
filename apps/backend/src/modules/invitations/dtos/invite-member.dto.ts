import { IsEmail, IsIn, IsOptional } from 'class-validator';

import type { InviteMemberRequest, WorkspaceRole } from '@mellon/shared';

export class InviteMemberDto implements InviteMemberRequest {
  @IsEmail()
  email!: string;

  @IsOptional()
  @IsIn(['MEMBER', 'GUEST'])
  role?: WorkspaceRole;
}
