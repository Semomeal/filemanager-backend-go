import { Controller, Get, Param, Query, Res } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { PreviewService } from './preview.service';

@ApiTags('preview')
@Controller()
export class PreviewController {
  constructor(private readonly previewService: PreviewService) {}

  @ApiOperation({
    summary: 'Get a file preview image',
    description: 'Returns a generated preview image, cached preview, or icon fallback depending on file type and preview availability.',
  })
  @ApiQuery({
    name: 'id',
    required: true,
    description: 'Target file path relative to the configured root.',
  })
  @ApiQuery({
    name: 'width',
    required: false,
    description: 'Requested preview width in pixels.',
  })
  @ApiQuery({
    name: 'height',
    required: false,
    description: 'Requested preview height in pixels.',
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
    summary: 'Get an icon asset',
    description: 'Returns a static icon file for the requested size and extension name.',
  })
  @ApiParam({
    name: 'size',
    required: true,
    description: 'Icon size folder, usually big or small.',
  })
  @ApiParam({
    name: 'name',
    required: true,
    description: 'Icon file name such as jpg.svg or pdf.svg.',
  })
  @Get('icons/:size/:name')
  getIcon(@Param('size') size: string, @Param('name') name: string, @Res() res: Response) {
    return this.previewService.sendIcon(res, size, name);
  }
}
