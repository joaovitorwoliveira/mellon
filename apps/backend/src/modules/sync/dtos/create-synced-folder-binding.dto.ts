import { IsString, IsUUID, MaxLength } from 'class-validator';

import type { CreateSyncedFolderBindingRequest } from '@mellon/shared';

const MAX_REPO_PATH_LENGTH = 1024;

export class CreateSyncedFolderBindingDto implements CreateSyncedFolderBindingRequest {
  @IsUUID()
  repoConnectionId!: string;

  @IsUUID()
  folderId!: string;

  @IsString()
  @MaxLength(MAX_REPO_PATH_LENGTH)
  repoPath!: string;
}
