import { Controller, Get, Param, Req } from '@nestjs/common';
import { Request } from 'express';
import { MetaService } from './meta.service';

@Controller('info')
export class MetaController {
  constructor(private readonly metaService: MetaService) {}

  @Get()
  getStats() {
    return this.metaService.getStats();
  }

  @Get([':id', '*'])
  getMeta(@Param('id') id: string, @Req() req: Request) {
    const wildcardPath = typeof req.params['0'] === 'string' ? req.params['0'] : '';
    return this.metaService.getMeta(id || wildcardPath);
  }
}
