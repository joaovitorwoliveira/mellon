import { IsString, MinLength } from 'class-validator';

import type { CreateWorkspaceRequest } from '@mellon/shared';

export class CreateWorkspaceDto implements CreateWorkspaceRequest {
  @IsString()
  @MinLength(1)
  name!: string;
}
