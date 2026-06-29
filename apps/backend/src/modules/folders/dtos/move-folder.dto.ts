import type { MoveFolderRequest } from '@mellon/shared';
import { IsUUID, ValidateIf } from 'class-validator';

export class MoveFolderDto implements MoveFolderRequest {
  @ValidateIf((dto: MoveFolderDto) => dto.parentId !== null)
  @IsUUID()
  parentId!: string | null;
}
