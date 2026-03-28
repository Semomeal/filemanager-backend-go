import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { Response } from 'express';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import * as path from 'node:path';
import sharp from 'sharp';
import { AppConfigService } from '../config/config.service';
import { StorageService } from '../common/storage/storage.service';

@Injectable()
export class PreviewService {
  constructor(
    private readonly storage: StorageService,
    private readonly configService: AppConfigService,
  ) {}

  async sendPreview(res: Response, id: string, width?: string, height?: string) {
    if (this.configService.get().preview === 'none') {
      throw new InternalServerErrorException('Previews not configured');
    }

    const widthValue = this.parseDimension(width, 214);
    const heightValue = this.parseDimension(height, 163);
    const info = await this.storage.getInfo(id);

    if (!info) {
      return this.sendIconByExtension(res, undefined, 'big');
    }

    if ((info.size ?? 0) > 50 * 1000 * 1000 || widthValue > 2000 || heightValue > 2000) {
      return this.sendIconByExtension(res, info.name, 'big');
    }

    const sourcePath = this.storage.resolvePath(id);
    const previewPath = await this.resolvePreviewPath(id, widthValue, heightValue);
    const existingPreview = await this.findExistingPreview(previewPath);
    if (existingPreview === 'placeholder') {
      return this.sendIconByExtension(res, info.name, 'big');
    }
    if (existingPreview) {
      return res.sendFile(existingPreview);
    }

    await mkdir(path.dirname(previewPath), { recursive: true });

    try {
      const previewFile = this.configService.get().preview
        ? await this.createExternalPreview(sourcePath, previewPath, widthValue, heightValue)
        : await this.createLocalPreview(sourcePath, previewPath, widthValue, heightValue, info.name);

      if (!previewFile) {
        await this.writePreviewPlaceholder(previewPath);
        return this.sendIconByExtension(res, info.name, 'big');
      }

      return res.sendFile(previewFile);
    } catch {
      await this.writePreviewPlaceholder(previewPath);
      return this.sendIconByExtension(res, info.name, 'big');
    }
  }

  sendIcon(res: Response, size: string, name: string) {
    return res.sendFile(this.getIconPath(name, size));
  }

  private async resolvePreviewPath(id: string, width: number, height: number): Promise<string> {
    const sourcePath = this.storage.resolvePath(id);
    const folder = path.join(path.dirname(sourcePath), '.preview');
    const fileName = `${path.basename(sourcePath)}___${width}x${height}`;
    return path.join(folder, fileName);
  }

  private async findExistingPreview(previewPath: string): Promise<string | 'placeholder' | null> {
    for (const ext of ['.jpg', '.png']) {
      const candidate = `${previewPath}${ext}`;
      try {
        const fileStats = await stat(candidate);
        if (fileStats.size === 0) {
          return 'placeholder';
        }
        return candidate;
      } catch {
        continue;
      }
    }

    return null;
  }

  private async createLocalPreview(
    sourcePath: string,
    previewPath: string,
    width: number,
    height: number,
    fileName: string,
  ): Promise<string | null> {
    if (!this.isImageFile(fileName)) {
      return null;
    }

    const outputPath = `${previewPath}.jpg`;
    await sharp(sourcePath).resize(width, height, { fit: 'cover' }).jpeg().toFile(outputPath);
    return outputPath;
  }

  private async createExternalPreview(
    sourcePath: string,
    previewPath: string,
    width: number,
    height: number,
  ): Promise<string | null> {
    const previewUrl = this.configService.get().preview;
    if (!previewUrl) {
      return null;
    }

    const fileBuffer = await readFile(sourcePath);
    const form = new FormData();
    form.set('width', String(width));
    form.set('height', String(height));
    form.set('name', path.basename(sourcePath));
    form.set('file', new Blob([fileBuffer]), path.basename(sourcePath));

    const response = await fetch(previewUrl, {
      method: 'POST',
      body: form,
    });

    if (!response.ok) {
      throw new Error(`preview service ${response.status}`);
    }

    const contentType = response.headers.get('content-type') ?? 'image/jpeg';
    const ext = contentType.includes('png') ? '.png' : '.jpg';
    const buffer = Buffer.from(await response.arrayBuffer());
    const outputPath = `${previewPath}${ext}`;
    await writeFile(outputPath, buffer);
    return outputPath;
  }

  private async writePreviewPlaceholder(previewPath: string): Promise<void> {
    await writeFile(`${previewPath}.jpg`, Buffer.alloc(0));
  }

  private sendIconByExtension(res: Response, fileName: string | undefined, size: string) {
    const extension = fileName ? path.extname(fileName).slice(1) : 'unavailable';
    return res.sendFile(this.getIconPath(`${extension}.svg`, size));
  }

  private getIconPath(name: string, size: string): string {
    const safeName = name.replace(/[^A-Za-z0-9.]/g, '');
    const iconsRoot = path.resolve(process.cwd(), 'icons', size);
    const candidate = path.join(iconsRoot, safeName);
    const fallback = path.join(iconsRoot, 'file.svg');

    if (!path.resolve(candidate).startsWith(iconsRoot)) {
      return fallback;
    }

    return candidate;
  }

  private parseDimension(value: string | undefined, fallback: number): number {
    const parsed = Number.parseInt(value ?? '', 10);
    return Number.isFinite(parsed) ? parsed : fallback;
  }

  private isImageFile(name: string): boolean {
    return ['.jpg', '.jpeg', '.png', '.gif', '.tiff', '.webp', '.bmp'].includes(
      path.extname(name).toLowerCase(),
    );
  }
}
