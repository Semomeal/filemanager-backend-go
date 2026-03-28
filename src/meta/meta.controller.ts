import { Controller, Get, Param, Req } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { MetaService } from './meta.service';

@ApiTags('meta')
@Controller('info')
export class MetaController {
  constructor(private readonly metaService: MetaService) {}

  @ApiOperation({
    summary: '파일 시스템 통계 조회',
    description: '설정된 루트가 위치한 파일 시스템의 사용량, 여유 용량, 전체 용량을 반환합니다.',
  })
  @Get()
  getStats() {
    return this.metaService.getStats();
  }

  @ApiOperation({
    summary: '파일 또는 폴더 메타데이터 조회',
    description: '대상 항목 타입에 따라 폴더 집계 정보, 오디오 태그, 이미지 EXIF 또는 null을 반환합니다.',
  })
  @ApiParam({
    name: 'id',
    required: false,
    description: '설정된 루트 디렉토리 기준의 파일 또는 폴더 경로입니다.',
  })
  @Get([':id', '*'])
  getMeta(@Param('id') id: string, @Req() req: Request) {
    const wildcardPath = typeof req.params['0'] === 'string' ? req.params['0'] : '';
    return this.metaService.getMeta(id || wildcardPath);
  }
}
