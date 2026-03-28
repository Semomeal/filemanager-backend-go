import { IsArray, IsOptional, IsString } from 'class-validator';

export class FileUpdateDto {
  @IsString()
  operation!: string;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  target?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  ids?: string[];
}
