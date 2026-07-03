import { IsUUID, ValidateIf } from 'class-validator';

import type { MoveFileRequest } from '@mellon/shared';

export class MoveFileDto implements MoveFileRequest {
  @ValidateIf((dto: MoveFileDto) => dto.folderId !== null)
  @IsUUID()
  folderId!: string | null;
}
