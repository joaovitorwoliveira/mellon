import { IsString, MinLength } from 'class-validator';

import type { UpdateWorkspaceRequest } from '@mellon/shared';

export class UpdateWorkspaceDto implements UpdateWorkspaceRequest {
  @IsString()
  @MinLength(1)
  name!: string;
}
