import { IsEmail, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

import type { RegisterRequest } from '@mellon/shared';

const MIN_PASSWORD_LENGTH = 8;
const MAX_NAME_LENGTH = 80;

export class RegisterDto implements RegisterRequest {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(MIN_PASSWORD_LENGTH)
  password!: string;

  @IsOptional()
  @IsString()
  @MaxLength(MAX_NAME_LENGTH)
  name?: string;
}
