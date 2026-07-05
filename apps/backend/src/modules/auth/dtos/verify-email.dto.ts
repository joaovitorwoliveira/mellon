import { IsString, MinLength } from 'class-validator';

import type { VerifyEmailRequest } from '@mellon/shared';

export class VerifyEmailDto implements VerifyEmailRequest {
  @IsString()
  @MinLength(1)
  token!: string;
}
