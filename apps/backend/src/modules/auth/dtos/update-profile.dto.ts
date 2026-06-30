import type { UpdateProfileRequest } from '@mellon/shared';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';

const MAX_NAME_LENGTH = 100;
const MAX_AVATAR_URL_LENGTH = 750_000;

export class UpdateProfileDto implements UpdateProfileRequest {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(MAX_NAME_LENGTH)
  name?: string;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(MAX_AVATAR_URL_LENGTH)
  avatarUrl?: string | null;
}
