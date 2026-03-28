import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Stats } from 'node:fs';
import { cp, mkdir, readdir, rename, rm, stat, statfs, writeFile } from 'node:fs/promises';
import * as path from 'node:path';
import { AppConfigService } from '../../config/config.service';
import { FileEntry, FileStats, ListOptions } from './storage.types';

@Injectable()
export class StorageService {
  constructor(private readonly configService: AppConfigService) {}

  async list(id: string, options: ListOptions): Promise<FileEntry[]> {
    const absolutePath = this.resolveAbsolutePath(id);
    const directoryStats = await this.safeStat(absolutePath);
    if (!directoryStats?.isDirectory()) {
      throw new NotFoundException(`Directory not found: ${id}`);
    }

    if (options.includeSubFolders && options.search) {
      return this.searchEntries(absolutePath, options.search);
    }

    return this.readDirectoryEntries(absolutePath);
  }

  async getInfo(id: string): Promise<FileEntry | null> {
    const absolutePath = this.resolveAbsolutePath(id);
    const itemStats = await this.safeStat(absolutePath);
    if (!itemStats) {
      return null;
    }

    return this.buildEntry(absolutePath, itemStats);
  }

  resolvePath(id: string): string {
    return this.resolveAbsolutePath(id);
  }

  async rename(id: string, name: string): Promise<FileEntry> {
    const nextName = this.validateName(name);
    const currentPath = this.resolveAbsolutePath(id);
    const currentStats = await this.safeStat(currentPath);
    if (!currentStats) {
      throw new NotFoundException(`Item not found: ${id}`);
    }

    const nextPath = await this.ensureUniquePath(path.dirname(currentPath), nextName);
    await rename(currentPath, nextPath);

    return this.requireInfo(this.toId(nextPath));
  }

  async move(ids: string[], target: string): Promise<FileEntry[]> {
    const targetDirectory = this.resolveAbsolutePath(target);
    const targetStats = await this.safeStat(targetDirectory);
    if (!targetStats?.isDirectory()) {
      throw new NotFoundException(`Target directory not found: ${target}`);
    }

    const result: FileEntry[] = [];
    for (const id of ids) {
      const currentPath = this.resolveAbsolutePath(id);
      const currentStats = await this.safeStat(currentPath);
      if (!currentStats) {
        throw new NotFoundException(`Item not found: ${id}`);
      }

      const nextPath = await this.ensureUniquePath(targetDirectory, path.basename(currentPath));
      await rename(currentPath, nextPath);
      result.push(await this.requireInfo(this.toId(nextPath)));
    }

    return result;
  }

  async copy(ids: string[], target: string): Promise<FileEntry[]> {
    const targetDirectory = this.resolveAbsolutePath(target);
    const targetStats = await this.safeStat(targetDirectory);
    if (!targetStats?.isDirectory()) {
      throw new NotFoundException(`Target directory not found: ${target}`);
    }

    const result: FileEntry[] = [];
    for (const id of ids) {
      const sourcePath = this.resolveAbsolutePath(id);
      const sourceStats = await this.safeStat(sourcePath);
      if (!sourceStats) {
        throw new NotFoundException(`Item not found: ${id}`);
      }

      const nextPath = await this.ensureUniquePath(targetDirectory, path.basename(sourcePath));
      await cp(sourcePath, nextPath, { recursive: true, errorOnExist: false });
      result.push(await this.requireInfo(this.toId(nextPath)));
    }

    return result;
  }

  async create(parentId: string, name: string, type: 'file' | 'folder'): Promise<FileEntry> {
    const nextName = this.validateName(name);
    const parentPath = this.resolveAbsolutePath(parentId);
    const parentStats = await this.safeStat(parentPath);
    if (!parentStats?.isDirectory()) {
      throw new NotFoundException(`Parent directory not found: ${parentId}`);
    }

    const nextPath = await this.ensureUniquePath(parentPath, nextName);
    if (type === 'folder') {
      await mkdir(nextPath, { recursive: true });
    } else {
      await writeFile(nextPath, Buffer.alloc(0));
    }

    return this.requireInfo(this.toId(nextPath));
  }

  async remove(ids: string[]): Promise<void> {
    for (const id of ids) {
      const absolutePath = this.resolveAbsolutePath(id);
      await rm(absolutePath, { recursive: true, force: true });
    }
  }

  async upload(baseId: string, filename: string, file: Buffer): Promise<FileEntry> {
    const basePath = this.resolveAbsolutePath(baseId || '/');
    const baseStats = await this.safeStat(basePath);
    if (!baseStats?.isDirectory()) {
      throw new NotFoundException(`Target directory not found: ${baseId}`);
    }

    const normalizedFilename = filename.replace(/\\/g, '/');
    const parts = normalizedFilename.split('/').filter(Boolean);
    if (parts.length === 0) {
      throw new BadRequestException('filename is required');
    }

    const fileName = this.validateName(parts.pop() ?? '');
    let currentPath = basePath;

    for (const segment of parts) {
      const safeSegment = this.validateName(segment);
      currentPath = path.join(currentPath, safeSegment);
      await mkdir(currentPath, { recursive: true });
    }

    const targetPath = await this.ensureUniquePath(currentPath, fileName);
    await writeFile(targetPath, file);

    return this.requireInfo(this.toId(targetPath));
  }

  async getStats(): Promise<FileStats> {
    const rootPath = this.getRootPath();

    try {
      const fsStats = await statfs(rootPath);
      const total = fsStats.blocks * fsStats.bsize;
      const free = fsStats.bavail * fsStats.bsize;
      const used = total - free;

      return { used, free, total };
    } catch {
      return { used: 0, free: 0, total: 0 };
    }
  }

  private getRootPath(): string {
    // Allow the root to be swapped centrally without rewiring every consumer.
    const configuredRoot = this.configService.getRoot();
    return path.resolve(configuredRoot || process.cwd());
  }

  private normalizeId(id: string): string {
    const raw = (id || '/').replace(/\\/g, '/');
    const normalized = path.posix.normalize(raw.startsWith('/') ? raw : `/${raw}`);

    if (normalized.includes('..')) {
      throw new BadRequestException(`Invalid path: ${id}`);
    }

    return normalized === '/' ? '/' : normalized.replace(/\/$/, '');
  }

  private resolveAbsolutePath(id: string): string {
    const normalizedId = this.normalizeId(id);
    const rootPath = this.getRootPath();
    const relativePath = normalizedId === '/' ? '.' : `.${normalizedId}`;
    const absolutePath = path.resolve(rootPath, relativePath);

    // Every resolved path must stay inside the configured root.
    if (absolutePath !== rootPath && !absolutePath.startsWith(`${rootPath}${path.sep}`)) {
      throw new BadRequestException(`Path escapes root: ${id}`);
    }

    return absolutePath;
  }

  private toId(absolutePath: string): string {
    const rootPath = this.getRootPath();
    const relativePath = path.relative(rootPath, absolutePath);
    if (!relativePath) {
      return '/';
    }

    return `/${relativePath.split(path.sep).join('/')}`;
  }

  private async readDirectoryEntries(directoryPath: string): Promise<FileEntry[]> {
    const entries = await readdir(directoryPath, { withFileTypes: true });
    const visibleEntries = entries.filter((entry) => !this.isHidden(entry.name));
    const result = await Promise.all(
      visibleEntries.map(async (entry) => {
        const absolutePath = path.join(directoryPath, entry.name);
        const itemStats = await stat(absolutePath);
        return this.buildEntry(absolutePath, itemStats);
      }),
    );

    return result.sort((a, b) => a.name.localeCompare(b.name));
  }

  private async searchEntries(directoryPath: string, search: string): Promise<FileEntry[]> {
    const matches: FileEntry[] = [];
    const query = search.toLowerCase();

    // Search walks child folders recursively so the API matches the Go behavior.
    const walk = async (currentPath: string): Promise<void> => {
      const entries = await readdir(currentPath, { withFileTypes: true });

      for (const entry of entries) {
        if (this.isHidden(entry.name)) {
          continue;
        }

        const absolutePath = path.join(currentPath, entry.name);
        const itemStats = await stat(absolutePath);
        if (entry.name.toLowerCase().includes(query)) {
          matches.push(await this.buildEntry(absolutePath, itemStats));
        }

        if (entry.isDirectory()) {
          await walk(absolutePath);
        }
      }
    };

    await walk(directoryPath);

    return matches.sort((a, b) => a.name.localeCompare(b.name));
  }

  private async buildEntry(absolutePath: string, itemStats: Stats): Promise<FileEntry> {
    const isDirectory = itemStats.isDirectory();
    // Normalize filesystem metadata into the response shape expected by the API.
    const entry: FileEntry = {
      id: this.toId(absolutePath),
      name: path.basename(absolutePath),
      type: isDirectory ? 'folder' : 'file',
      date: this.formatDate(itemStats.mtime),
    };

    if (isDirectory) {
      const entries = await readdir(absolutePath, { withFileTypes: true });
      const visibleCount = entries.filter((entryItem) => !this.isHidden(entryItem.name)).length;
      entry.count = visibleCount;
      entry.lazy = visibleCount > 0;
    } else {
      entry.size = itemStats.size;
    }

    return entry;
  }

  private async requireInfo(id: string): Promise<FileEntry> {
    const info = await this.getInfo(id);
    if (!info) {
      throw new InternalServerErrorException(`Failed to load item info: ${id}`);
    }

    return info;
  }

  private async safeStat(absolutePath: string) {
    try {
      return await stat(absolutePath);
    } catch {
      return null;
    }
  }

  private isHidden(name: string): boolean {
    return name.startsWith('.');
  }

  private validateName(name: string): string {
    const trimmed = name.trim();
    if (!trimmed) {
      throw new BadRequestException('name is required');
    }

    if (trimmed === '.' || trimmed === '..' || trimmed.includes('/') || trimmed.includes('\\')) {
      throw new BadRequestException(`Invalid name: ${name}`);
    }

    return trimmed;
  }

  private async ensureUniquePath(directoryPath: string, fileName: string): Promise<string> {
    // Keep the Go server behavior of avoiding collisions by suffixing "(n)".
    const parsed = path.parse(fileName);
    let candidate = path.join(directoryPath, fileName);
    let index = 1;

    while (await this.safeStat(candidate)) {
      const suffix = ` (${index})`;
      candidate = path.join(directoryPath, `${parsed.name}${suffix}${parsed.ext}`);
      index += 1;
    }

    return candidate;
  }

  private formatDate(value: Date): string {
    const year = value.getUTCFullYear();
    const month = String(value.getUTCMonth() + 1).padStart(2, '0');
    const day = String(value.getUTCDate()).padStart(2, '0');
    const hours = String(value.getUTCHours()).padStart(2, '0');
    const minutes = String(value.getUTCMinutes()).padStart(2, '0');
    const seconds = String(value.getUTCSeconds()).padStart(2, '0');

    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  }
}
