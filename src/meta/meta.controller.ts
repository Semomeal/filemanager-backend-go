import { Controller, Get, Param, Req } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { MetaService } from './meta.service';

@ApiTags('meta')
@Controller('info')
export class MetaController {
  constructor(private readonly metaService: MetaService) {}

  @ApiOperation({
    summary: 'Get filesystem statistics',
    description: 'Returns used, free, and total storage values for the configured root filesystem.',
  })
  @Get()
  getStats() {
    return this.metaService.getStats();
  }

  @ApiOperation({
    summary: 'Get metadata for a file or folder',
    description: 'Returns folder aggregate stats, audio tags, image EXIF data, or null depending on the target item type.',
  })
  @ApiParam({
    name: 'id',
    required: false,
    description: 'File or folder path relative to the configured root.',
  })
  @Get([':id', '*'])
  getMeta(@Param('id') id: string, @Req() req: Request) {
    const wildcardPath = typeof req.params['0'] === 'string' ? req.params['0'] : '';
    return this.metaService.getMeta(id || wildcardPath);
  }
}
