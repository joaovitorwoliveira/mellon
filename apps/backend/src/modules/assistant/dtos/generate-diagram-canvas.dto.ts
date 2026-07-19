import { IsOptional, IsUUID, ValidateIf } from 'class-validator';

import type { GenerateDiagramCanvasRequest } from '@mellon/shared';

export class GenerateDiagramCanvasDto implements GenerateDiagramCanvasRequest {
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsUUID()
  folderId?: string | null;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsUUID()
  openFileId?: string | null;
}
