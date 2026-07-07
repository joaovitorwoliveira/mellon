import { IsOptional, IsString, MinLength } from 'class-validator';

import type { SetPasswordRequest } from '@mellon/shared';

export class SetPasswordDto implements SetPasswordRequest {
  @IsOptional()
  @IsString()
  currentPassword?: string;

  @IsString()
  @MinLength(8)
  newPassword!: string;
}
