import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

import {
  MAX_ASSISTANT_MENTIONED_FILES,
  MAX_ASSISTANT_MESSAGE_LENGTH,
  SKILL_IDS,
  type SendAssistantMessageRequest,
  type SkillId,
} from '@mellon/shared';

export class SendAssistantMessageDto implements SendAssistantMessageRequest {
  @IsString()
  @IsNotEmpty()
  @MaxLength(MAX_ASSISTANT_MESSAGE_LENGTH)
  content!: string;

  @IsString()
  @IsIn(SKILL_IDS)
  skillId!: SkillId;

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(MAX_ASSISTANT_MENTIONED_FILES)
  @IsUUID('4', { each: true })
  mentionedFileIds?: string[];

  @IsOptional()
  @IsUUID()
  openFileId?: string | null;
}
