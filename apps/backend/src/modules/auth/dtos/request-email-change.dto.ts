import { IsEmail, IsOptional, IsString } from 'class-validator';

import type { RequestEmailChangeRequest } from '@mellon/shared';

export class RequestEmailChangeDto implements RequestEmailChangeRequest {
  @IsEmail()
  newEmail!: string;

  @IsOptional()
  @IsString()
  currentPassword?: string;
}
