import { Equals, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

import type { UpdateProfileRequest } from '@mellon/shared';

const MAX_NAME_LENGTH = 100;

export class UpdateProfileDto implements UpdateProfileRequest {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(MAX_NAME_LENGTH)
  name?: string;

  @IsOptional()
  @Equals(null)
  avatarKey?: null;
}
