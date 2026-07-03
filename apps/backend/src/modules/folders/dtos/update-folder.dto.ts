import { IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min } from 'class-validator';

import type { UpdateFolderRequest } from '@mellon/shared';

const MAX_NAME_LENGTH = 255;

export class UpdateFolderDto implements UpdateFolderRequest {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(MAX_NAME_LENGTH)
  name?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}
