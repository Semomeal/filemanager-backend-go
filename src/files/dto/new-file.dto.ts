import { IsIn, IsString } from 'class-validator';

export class NewFileDto {
  @IsString()
  name!: string;

  @IsString()
  @IsIn(['file', 'folder'])
  type!: 'file' | 'folder';
}
