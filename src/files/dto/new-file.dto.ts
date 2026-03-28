import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsString } from 'class-validator';

export class NewFileDto {
  @ApiProperty({
    description: 'Name of the file or folder to create',
    example: 'uploads',
  })
  @IsString()
  name!: string;

  @ApiProperty({
    description: 'Whether to create a file or folder',
    enum: ['file', 'folder'],
    example: 'folder',
  })
  @IsString()
  @IsIn(['file', 'folder'])
  type!: 'file' | 'folder';
}
