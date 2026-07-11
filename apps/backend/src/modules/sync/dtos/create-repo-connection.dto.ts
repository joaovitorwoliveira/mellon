import { IsInt, IsNotEmpty, IsPositive, IsString, MaxLength } from 'class-validator';

import type { CreateRepoConnectionRequest } from '@mellon/shared';

const MAX_REPO_FULL_NAME_LENGTH = 255;
const MAX_BRANCH_LENGTH = 255;

export class CreateRepoConnectionDto implements CreateRepoConnectionRequest {
  @IsInt()
  @IsPositive()
  installationId!: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(MAX_REPO_FULL_NAME_LENGTH)
  repoFullName!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(MAX_BRANCH_LENGTH)
  branch!: string;
}
