import { IsIn } from 'class-validator';

import type { UpdateMemberRoleRequest, WorkspaceRole } from '@mellon/shared';

export class UpdateMemberRoleDto implements UpdateMemberRoleRequest {
  @IsIn(['MEMBER', 'GUEST'])
  role!: WorkspaceRole;
}
