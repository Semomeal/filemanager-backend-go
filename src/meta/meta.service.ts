import { Injectable, NotFoundException } from '@nestjs/common';
import { parse as parseExif } from 'exifr';
import { parseFile as parseMusicMetadata } from 'music-metadata';
import { readdir, stat } from 'node:fs/promises';
import * as path from 'node:path';
import { StorageService } from '../common/storage/storage.service';

type MusicMeta = {
  title: string;
  artist: string;
  album: string;
  year: string;
  genre: string;
};

type FolderInfo = {
  size: number;
  count: number;
};

@Injectable()
export class MetaService {
  constructor(private readonly storage: StorageService) {}

  getStats() {
    return this.storage.getStats();
  }

  async getMeta(id: string) {
    const info = await this.storage.getInfo(id);
    if (!info) {
      throw new NotFoundException('Access denied');
    }

    if (info.type === 'folder') {
      return this.getFolderInfo(id);
    }

    if (this.isAudioFile(info.name)) {
      return this.getMusicMetaInfo(id);
    }

    if (this.isImageFile(info.name)) {
      return this.getImageMetaInfo(id);
    }

    return null;
  }

  private async getMusicMetaInfo(id: string): Promise<MusicMeta> {
    const absolutePath = this.storage.resolvePath(id);
    const metadata = await parseMusicMetadata(absolutePath);
    const year = metadata.common.year ? String(metadata.common.year) : '';

    return {
      title: metadata.common.title ?? '',
      artist: metadata.common.artist ?? '',
      album: metadata.common.album ?? '',
      year,
      genre: metadata.common.genre?.[0] ?? '',
    };
  }

  private async getImageMetaInfo(id: string): Promise<Record<string, string>> {
    const absolutePath = this.storage.resolvePath(id);
    const metadata = await parseExif(absolutePath);
    if (!metadata || typeof metadata !== 'object') {
      return {};
    }

    const entries = Object.entries(metadata).filter(([, value]) =>
      ['string', 'number', 'boolean'].includes(typeof value),
    );

    return Object.fromEntries(entries.map(([key, value]) => [key, String(value)]));
  }

  private async getFolderInfo(id: string): Promise<FolderInfo> {
    const absolutePath = this.storage.resolvePath(id);
    return this.walkDirectory(absolutePath);
  }

  private async walkDirectory(directoryPath: string): Promise<FolderInfo> {
    const entries = await readdir(directoryPath, { withFileTypes: true });
    let size = 0;
    let count = 0;

    for (const entry of entries) {
      if (entry.name.startsWith('.')) {
        continue;
      }

      count += 1;
      const absolutePath = path.join(directoryPath, entry.name);

      if (entry.isDirectory()) {
        const nested = await this.walkDirectory(absolutePath);
        size += nested.size;
      } else {
        const itemStats = await stat(absolutePath);
        size += itemStats.size;
      }
    }

    return { size, count };
  }

  private isAudioFile(name: string): boolean {
    return ['.mp3', '.wav', '.wma', '.aif', '.aiff', '.m4a', '.flac', '.ogg'].includes(
      path.extname(name).toLowerCase(),
    );
  }

  private isImageFile(name: string): boolean {
    return ['.jpg', '.jpeg', '.png', '.gif', '.tiff', '.webp'].includes(
      path.extname(name).toLowerCase(),
    );
  }
}
