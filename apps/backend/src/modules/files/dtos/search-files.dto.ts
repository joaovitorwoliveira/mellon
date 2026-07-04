import { IsString, MinLength } from 'class-validator';

const MIN_QUERY_LENGTH = 2;

export class SearchFilesDto {
  @IsString()
  @MinLength(MIN_QUERY_LENGTH)
  q!: string;
}
