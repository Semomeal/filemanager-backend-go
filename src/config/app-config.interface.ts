export interface AppConfig {
  root: string;
  preview: string;
  uploadLimit: number;
  readonly: boolean;
  server: {
    port: number;
    cors: string[];
  };
}
