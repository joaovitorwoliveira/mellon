import { IsEmail, IsString, MinLength } from 'class-validator';

import type { RegisterRequest } from '@mellon/shared';

const MIN_PASSWORD_LENGTH = 8;

export class RegisterDto implements RegisterRequest {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(MIN_PASSWORD_LENGTH)
  password!: string;
}
