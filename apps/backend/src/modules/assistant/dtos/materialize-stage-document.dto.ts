import { IsIn, IsOptional, IsString, IsUUID, ValidateIf } from 'class-validator';

import { SKILL_IDS, type MaterializeStageDocumentRequest, type SkillId } from '@mellon/shared';

export class MaterializeStageDocumentDto implements MaterializeStageDocumentRequest {
  @IsString()
  @IsIn(SKILL_IDS)
  skillId!: SkillId;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsUUID()
  folderId?: string | null;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsUUID()
  previousDocumentId?: string | null;
}
