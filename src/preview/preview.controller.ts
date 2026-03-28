import { Controller, Get, Param, Query, Res } from '@nestjs/common';
import { Response } from 'express';
import { PreviewService } from './preview.service';

@Controller()
export class PreviewController {
  constructor(private readonly previewService: PreviewService) {}

  @Get('preview')
  getPreview(
    @Res() res: Response,
    @Query('id') id: string,
    @Query('width') width?: string,
    @Query('height') height?: string,
  ) {
    return this.previewService.sendPreview(res, id, width, height);
  }

  @Get('icons/:size/:name')
  getIcon(@Param('size') size: string, @Param('name') name: string, @Res() res: Response) {
    return this.previewService.sendIcon(res, size, name);
  }
}
