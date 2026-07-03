import { IsEmail } from 'class-validator';

import type { ForgotPasswordRequest } from '@mellon/shared';

export class ForgotPasswordDto implements ForgotPasswordRequest {
  @IsEmail()
  email!: string;
}
