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
    summary: '루트 디렉토리 항목 조회',
    description: '설정된 루트 디렉토리에서 보이는 파일과 폴더 목록을 반환합니다.',
  })
  @ApiQuery({
    name: 'text',
    required: false,
    description: '선택 검색어입니다. 값이 있으면 일치하는 항목을 재귀적으로 검색합니다.',
  })
  @Get('files')
  listRoot(@Query('text') search?: string) {
    return this.filesService.listRoot(search);
  }

  @ApiOperation({
    summary: '하위 디렉토리 항목 조회',
    description: '설정된 루트 기준으로 요청한 경로 아래의 파일과 폴더 목록을 반환합니다.',
  })
  @ApiParam({
    name: 'path',
    required: false,
    description: '설정된 루트 디렉토리 기준의 상대 경로입니다.',
  })
  @ApiQuery({
    name: 'text',
    required: false,
    description: '선택 검색어입니다. 요청한 경로 범위 안에서 재귀적으로 검색합니다.',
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
    summary: '단일 파일 또는 폴더 이름 변경',
    description: '대상 경로와 operation=rename 요청 본문을 이용해 파일 또는 폴더 이름을 변경합니다.',
  })
  @ApiParam({
    name: 'id',
    required: false,
    description: '설정된 루트 디렉토리 기준의 파일 또는 폴더 경로입니다.',
  })
  @ApiBody({ type: FileUpdateDto })
  @Put(['files/:id', 'files/*'])
  rename(@Param('id') id: string, @Req() req: Request, @Body() body: FileUpdateDto) {
    return this.filesService.rename(this.resolveRoutePath(req, id), body);
  }

  @ApiOperation({
    summary: '여러 항목 이동 또는 복사',
    description: '여러 파일 또는 폴더를 대상 디렉토리로 이동하거나 복사합니다.',
  })
  @ApiBody({ type: FileUpdateDto })
  @Put('files')
  updateMany(@Body() body: FileUpdateDto) {
    return this.filesService.updateMany(body);
  }

  @ApiOperation({
    summary: '파일 또는 폴더 생성',
    description: '요청한 부모 디렉토리 안에 새 파일 또는 폴더를 생성합니다.',
  })
  @ApiParam({
    name: 'id',
    required: false,
    description: '설정된 루트 디렉토리 기준의 부모 디렉토리 경로입니다.',
  })
  @ApiBody({ type: NewFileDto })
  @Post(['files/:id', 'files/*'])
  create(@Param('id') id: string, @Req() req: Request, @Body() body: NewFileDto) {
    return this.filesService.create(this.resolveRoutePath(req, id), body);
  }

  @ApiOperation({
    summary: '여러 항목 삭제',
    description: '하나 이상의 파일 또는 폴더를 id 기준으로 삭제합니다.',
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
    summary: '파일 직접 응답',
    description: 'download 쿼리 유무에 따라 파일을 인라인 또는 다운로드 응답으로 반환합니다.',
  })
  @ApiQuery({
    name: 'id',
    required: true,
    description: '설정된 루트 디렉토리 기준의 파일 경로입니다.',
  })
  @ApiQuery({
    name: 'download',
    required: false,
    description: '값이 있으면 Content-Disposition이 attachment로 설정됩니다.',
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
    summary: '파일 업로드',
    description: '요청한 디렉토리로 파일을 업로드합니다. name 값에는 중첩 하위 경로를 포함할 수 있습니다.',
  })
  @ApiQuery({
    name: 'id',
    required: false,
    description: '설정된 루트 디렉토리 기준의 대상 디렉토리 경로입니다.',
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
