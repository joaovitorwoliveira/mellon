import type { CreateFolderRequest } from '@mellon/shared';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

const MAX_NAME_LENGTH = 255;

export class CreateFolderDto implements CreateFolderRequest {
  @IsString()
  @IsNotEmpty()
  @MaxLength(MAX_NAME_LENGTH)
  name!: string;

  @IsOptional()
  @IsUUID()
  parentId?: string | null;
}
