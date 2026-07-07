import { IsIn, IsString, MaxLength, MinLength } from 'class-validator';

import type { FeedbackType, SubmitFeedbackRequest } from '@mellon/shared';

const FEEDBACK_TYPES: FeedbackType[] = ['feature', 'improvement', 'bug'];

export class SubmitFeedbackDto implements SubmitFeedbackRequest {
  @IsIn(FEEDBACK_TYPES)
  type!: FeedbackType;

  @IsString()
  @MinLength(5)
  @MaxLength(2000)
  message!: string;
}
