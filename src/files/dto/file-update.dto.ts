import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsOptional, IsString } from 'class-validator';

export class FileUpdateDto {
  @ApiProperty({
    description: 'Operation name such as rename, move, or copy',
    example: 'rename',
  })
  @IsString()
  operation!: string;

  @ApiPropertyOptional({
    description: 'New file or folder name for rename operations',
    example: 'new-name.txt',
  })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({
    description: 'Target directory path for move or copy operations',
    example: '/archive',
  })
  @IsOptional()
  @IsString()
  target?: string;

  @ApiPropertyOptional({
    description: 'List of item ids to move, copy, or delete',
    example: ['/assets/a.txt', '/assets/b.txt'],
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  ids?: string[];
}
