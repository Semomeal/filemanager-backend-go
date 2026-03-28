import { Body, Controller, Delete, Get, Param, Post, Put, Query, Req, Res, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { FileUpdateDto } from './dto/file-update.dto';
import { NewFileDto } from './dto/new-file.dto';
import { FilesService } from './files.service';

type UploadedFilePayload = {
  buffer: Buffer;
  originalname: string;
};

@ApiTags('files')
@Controller()
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @ApiOperation({
    summary: 'List root directory items',
    description: 'Returns the visible files and folders from the configured root directory.',
  })
  @ApiQuery({
    name: 'text',
    required: false,
    description: 'Optional search text. When provided, matching items are searched recursively.',
  })
  @Get('files')
  listRoot(@Query('text') search?: string) {
    return this.filesService.listRoot(search);
  }

  @ApiOperation({
    summary: 'List items in a nested directory',
    description: 'Returns the visible files and folders for the requested path under the configured root.',
  })
  @ApiParam({
    name: 'path',
    required: false,
    description: 'Directory path relative to the configured root.',
  })
  @ApiQuery({
    name: 'text',
    required: false,
    description: 'Optional recursive search text scoped to the requested path.',
  })
  @Get(['files/:path', 'files/*'])
  list(@Param('path') path: string, @Req() req: Request, @Query('text') search?: string) {
    const resolvedPath = this.resolveRoutePath(req, path);

    if (!resolvedPath) {
      return this.filesService.listRoot(search);
    }

    return this.filesService.list(resolvedPath, search);
  }

  @ApiOperation({
    summary: 'Rename a single file or folder',
    description: 'Renames a single item using the target path and a body with operation=rename.',
  })
  @ApiParam({
    name: 'id',
    required: false,
    description: 'File or folder path relative to the configured root.',
  })
  @ApiBody({ type: FileUpdateDto })
  @Put(['files/:id', 'files/*'])
  rename(@Param('id') id: string, @Req() req: Request, @Body() body: FileUpdateDto) {
    return this.filesService.rename(this.resolveRoutePath(req, id), body);
  }

  @ApiOperation({
    summary: 'Move or copy multiple items',
    description: 'Performs move or copy operations for a list of item ids into a target directory.',
  })
  @ApiBody({ type: FileUpdateDto })
  @Put('files')
  updateMany(@Body() body: FileUpdateDto) {
    return this.filesService.updateMany(body);
  }

  @ApiOperation({
    summary: 'Create a file or folder',
    description: 'Creates a new file or folder inside the requested parent directory.',
  })
  @ApiParam({
    name: 'id',
    required: false,
    description: 'Parent directory path relative to the configured root.',
  })
  @ApiBody({ type: NewFileDto })
  @Post(['files/:id', 'files/*'])
  create(@Param('id') id: string, @Req() req: Request, @Body() body: NewFileDto) {
    return this.filesService.create(this.resolveRoutePath(req, id), body);
  }

  @ApiOperation({
    summary: 'Delete multiple items',
    description: 'Removes one or more files or folders by id.',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        ids: {
          type: 'array',
          items: { type: 'string' },
          example: ['/assets/temp.txt', '/assets/old-folder'],
        },
      },
      required: ['ids'],
    },
  })
  @Delete('files')
  removeMany(@Body('ids') ids: string[]) {
    return this.filesService.removeMany(ids);
  }

  @ApiOperation({
    summary: 'Serve a file directly',
    description: 'Returns the file as an inline response or download depending on the download query parameter.',
  })
  @ApiQuery({
    name: 'id',
    required: true,
    description: 'File path relative to the configured root.',
  })
  @ApiQuery({
    name: 'download',
    required: false,
    description: 'When present, forces Content-Disposition to attachment.',
  })
  @Get('direct')
  async direct(
    @Query('id') id: string,
    @Query('download') download: string | undefined,
    @Res() res: Response,
  ) {
    const file = await this.filesService.getDirectFile(id);
    const disposition = download === undefined ? 'inline' : 'attachment';

    res.setHeader('Content-Disposition', `${disposition}; filename="${encodeURIComponent(file.name)}"`);
    return res.sendFile(file.absolutePath);
  }

  @ApiOperation({
    summary: 'Upload a file',
    description: 'Uploads a file into the requested directory. Optional name can include nested subdirectories.',
  })
  @ApiQuery({
    name: 'id',
    required: false,
    description: 'Target directory path relative to the configured root.',
  })
  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  upload(
    @Query('id') id: string,
    @Body('name') name: string,
    @UploadedFile() file?: UploadedFilePayload,
  ) {
    return this.filesService.upload(id, name ?? file?.originalname ?? '', file?.buffer ?? Buffer.alloc(0));
  }

  private resolveRoutePath(req: Request, directParam?: string): string {
    const wildcardPath = typeof req.params['0'] === 'string' ? req.params['0'] : '';
    return directParam || wildcardPath;
  }
}
