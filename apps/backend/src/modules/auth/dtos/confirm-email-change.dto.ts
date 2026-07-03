import { IsString, MinLength } from 'class-validator';

import type { ConfirmEmailChangeRequest } from '@mellon/shared';

export class ConfirmEmailChangeDto implements ConfirmEmailChangeRequest {
  @IsString()
  @MinLength(1)
  token!: string;
}
