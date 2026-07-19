import { IsIn, IsNotEmpty, IsString, MaxLength } from 'class-validator';

import {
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
}
