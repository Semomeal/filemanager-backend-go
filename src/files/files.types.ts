import { FileEntry } from '../common/storage/storage.types';

export interface FileResult {
  id: string;
  name: string;
}

export interface SingleResultResponse {
  error?: string;
  result?: FileResult;
}

export interface MultiResultResponse {
  error?: string;
  result?: FileResult[];
}

export type FilesListResponse = FileEntry[];

export interface DirectFileResult {
  absolutePath: string;
  name: string;
}
