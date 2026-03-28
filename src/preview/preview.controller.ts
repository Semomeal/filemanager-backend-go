import { Controller, Get, Param, Query, Res } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { PreviewService } from './preview.service';

@ApiTags('preview')
@Controller()
export class PreviewController {
  constructor(private readonly previewService: PreviewService) {}

  @ApiOperation({
    summary: '파일 미리보기 이미지 조회',
    description: '파일 타입과 preview 가능 여부에 따라 생성된 미리보기, 캐시된 미리보기, 또는 아이콘 fallback을 반환합니다.',
  })
  @ApiQuery({
    name: 'id',
    required: true,
    description: '설정된 루트 디렉토리 기준의 대상 파일 경로입니다.',
  })
  @ApiQuery({
    name: 'width',
    required: false,
    description: '요청할 미리보기 너비(px)입니다.',
  })
  @ApiQuery({
    name: 'height',
    required: false,
    description: '요청할 미리보기 높이(px)입니다.',
  })
  @Get('preview')
  getPreview(
    @Res() res: Response,
    @Query('id') id: string,
    @Query('width') width?: string,
    @Query('height') height?: string,
  ) {
    return this.previewService.sendPreview(res, id, width, height);
  }

  @ApiOperation({
    summary: '아이콘 파일 조회',
    description: '요청한 크기와 확장자 이름에 맞는 정적 아이콘 파일을 반환합니다.',
  })
  @ApiParam({
    name: 'size',
    required: true,
    description: '아이콘 크기 폴더명입니다. 보통 big 또는 small 값을 사용합니다.',
  })
  @ApiParam({
    name: 'name',
    required: true,
    description: 'jpg.svg, pdf.svg 같은 아이콘 파일명입니다.',
  })
  @Get('icons/:size/:name')
  getIcon(@Param('size') size: string, @Param('name') name: string, @Res() res: Response) {
    return this.previewService.sendIcon(res, size, name);
  }
}
