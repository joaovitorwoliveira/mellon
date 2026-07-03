import { FileType as PrismaFileType } from '@prisma/client';
import {
  IsEnum,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

import type { CreateFileRequest, FileType, JsonValue } from '@mellon/shared';

const MAX_NAME_LENGTH = 255;

export class CreateFileDto implements CreateFileRequest {
  @IsString()
  @IsNotEmpty()
  @MaxLength(MAX_NAME_LENGTH)
  name!: string;

  @IsEnum(PrismaFileType)
  type!: FileType;

  @IsOptional()
  @IsUUID()
  folderId?: string | null;

  @IsOptional()
  @IsObject()
  content?: JsonValue;
}
