import { IsArray, IsOptional, IsUUID } from 'class-validator';

import type { WritebackBindingRequest } from '@mellon/shared';

const UUID_VERSION = '4';

export class WritebackBindingDto implements WritebackBindingRequest {
  @IsOptional()
  @IsArray()
  @IsUUID(UUID_VERSION, { each: true })
  fileIds?: string[];
}
