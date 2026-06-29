import type { JsonValue, UpdateFileContentRequest } from '@mellon/shared';
import { IsObject } from 'class-validator';

export class UpdateFileContentDto implements UpdateFileContentRequest {
  @IsObject()
  content!: JsonValue;
}
