import { IsUUID, ValidateIf } from 'class-validator';

import type { MoveFolderRequest } from '@mellon/shared';

export class MoveFolderDto implements MoveFolderRequest {
  @ValidateIf((dto: MoveFolderDto) => dto.parentId !== null)
  @IsUUID()
  parentId!: string | null;
}
