import { Body, Controller, Delete, Get, Param, Post, Put, Query, Req, Res, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Request, Response } from 'express';
import { FileUpdateDto } from './dto/file-update.dto';
import { NewFileDto } from './dto/new-file.dto';
import { FilesService } from './files.service';

type UploadedFilePayload = {
  buffer: Buffer;
  originalname: string;
};

@Controller()
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Get('files')
  listRoot(@Query('text') search?: string) {
    return this.filesService.listRoot(search);
  }

  @Get(['files/:path', 'files/*'])
  list(@Param('path') path: string, @Req() req: Request, @Query('text') search?: string) {
    const resolvedPath = this.resolveRoutePath(req, path);

    if (!resolvedPath) {
      return this.filesService.listRoot(search);
    }

    return this.filesService.list(resolvedPath, search);
  }

  @Put(['files/:id', 'files/*'])
  rename(@Param('id') id: string, @Req() req: Request, @Body() body: FileUpdateDto) {
    return this.filesService.rename(this.resolveRoutePath(req, id), body);
  }

  @Put('files')
  updateMany(@Body() body: FileUpdateDto) {
    return this.filesService.updateMany(body);
  }

  @Post(['files/:id', 'files/*'])
  create(@Param('id') id: string, @Req() req: Request, @Body() body: NewFileDto) {
    return this.filesService.create(this.resolveRoutePath(req, id), body);
  }

  @Delete('files')
  removeMany(@Body('ids') ids: string[]) {
    return this.filesService.removeMany(ids);
  }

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
