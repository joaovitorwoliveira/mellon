import { IsInt, IsObject, Min } from 'class-validator';

import type { JsonValue, UpdateFileContentRequest } from '@mellon/shared';

export class UpdateFileContentDto implements UpdateFileContentRequest {
  @IsObject()
  content!: JsonValue;

  @IsInt()
  @Min(1)
  expectedContentVersion!: number;
}
