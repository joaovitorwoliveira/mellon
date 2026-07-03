import { IsString, MinLength } from 'class-validator';

import type { ResetPasswordRequest } from '@mellon/shared';

export class ResetPasswordDto implements ResetPasswordRequest {
  @IsString()
  @MinLength(1)
  token!: string;

  @IsString()
  @MinLength(8)
  newPassword!: string;
}
