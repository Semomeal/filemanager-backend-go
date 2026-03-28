import { BadRequestException, Injectable } from '@nestjs/common';
import { StorageService } from '../common/storage/storage.service';
import { FileUpdateDto } from './dto/file-update.dto';
import { NewFileDto } from './dto/new-file.dto';
import {
  DirectFileResult,
  FileResult,
  FilesListResponse,
  MultiResultResponse,
  SingleResultResponse,
} from './files.types';

@Injectable()
export class FilesService {
  constructor(private readonly storage: StorageService) {}

  listRoot(search?: string): Promise<FilesListResponse> {
    return this.storage.list('/', { search, includeSubFolders: Boolean(search) });
  }

  list(path: string, search?: string): Promise<FilesListResponse> {
    return this.storage.list(path, { search, includeSubFolders: Boolean(search) });
  }

  async rename(id: string, body: FileUpdateDto): Promise<SingleResultResponse> {
    if (body.operation !== 'rename') {
      throw new BadRequestException("'operation' parameter must be provided as 'rename'");
    }

    if (!body.name) {
      throw new BadRequestException("'name' parameter must be provided");
    }

    const entry = await this.storage.rename(id, body.name);
    return { result: this.toResult(entry) };
  }

  async updateMany(body: FileUpdateDto): Promise<MultiResultResponse> {
    if (!body.operation || !body.target || !body.ids?.length) {
      throw new BadRequestException("'operation', 'target' and 'ids' parameters must be provided");
    }

    if (body.operation === 'move') {
      const entries = await this.storage.move(body.ids, body.target);
      return { result: entries.map((entry) => this.toResult(entry)) };
    }

    if (body.operation === 'copy') {
      const entries = await this.storage.copy(body.ids, body.target);
      return { result: entries.map((entry) => this.toResult(entry)) };
    }

    throw new BadRequestException('operation is not supported');
  }

  async create(parentId: string, body: NewFileDto): Promise<SingleResultResponse> {
    if (!body.name || !body.type) {
      throw new BadRequestException("'type' and 'name' parameters must be provided");
    }

    const entry = await this.storage.create(parentId, body.name, body.type);
    return { result: this.toResult(entry) };
  }

  async removeMany(ids: string[]): Promise<MultiResultResponse> {
    if (!ids?.length) {
      throw new BadRequestException('IDs are not provided');
    }

    await this.storage.remove(ids);
    return {};
  }

  async upload(baseId: string, filename: string, file: Buffer): Promise<SingleResultResponse> {
    if (!file.length) {
      throw new BadRequestException('The file has not been uploaded');
    }

    const entry = await this.storage.upload(baseId, filename, file);
    return { result: this.toResult(entry) };
  }

  async getDirectFile(id: string): Promise<DirectFileResult> {
    if (!id) {
      throw new BadRequestException('id not provided');
    }

    const info = await this.storage.getInfo(id);
    if (!info || info.type !== 'file') {
      throw new BadRequestException('Access denied');
    }

    return {
      absolutePath: this.storage.resolvePath(id),
      name: info.name,
    };
  }

  private toResult(entry: FileResult): FileResult {
    return {
      id: entry.id,
      name: entry.name,
    };
  }
}
