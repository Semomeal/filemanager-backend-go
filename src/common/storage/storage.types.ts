export interface FileEntry {
  id: string;
  name: string;
  type: string;
  size?: number;
  date: string;
  count?: number;
  lazy?: boolean;
}

export interface ListOptions {
  search?: string;
  includeSubFolders: boolean;
}

export interface FileStats {
  used: number;
  free: number;
  total: number;
}
