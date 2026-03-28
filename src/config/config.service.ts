import { Injectable } from '@nestjs/common';
import { ConfigService as NestConfigService } from '@nestjs/config';
import { AppConfig } from './app-config.interface';

@Injectable()
export class AppConfigService {
  private config: AppConfig;

  constructor(private readonly nestConfigService: NestConfigService) {
    this.config = this.loadConfig();
  }

  get(): AppConfig {
    return this.config;
  }

  getRoot(): string {
    return this.config.root;
  }

  setRoot(root: string): AppConfig {
    this.config = {
      ...this.config,
      root,
    };

    return this.config;
  }

  patch(next: Partial<AppConfig>): AppConfig {
    this.config = {
      ...this.config,
      ...next,
      server: {
        ...this.config.server,
        ...(next.server ?? {}),
      },
    };

    return this.config;
  }

  reload(): AppConfig {
    this.config = this.loadConfig();
    return this.config;
  }

  private loadConfig(): AppConfig {
    return {
      root: this.nestConfigService.get<string>('APP_ROOT') ?? '',
      preview: this.nestConfigService.get<string>('APP_PREVIEW') ?? '',
      uploadLimit: Number(this.nestConfigService.get<string>('APP_UPLOADLIMIT') ?? 10_000_000),
      readonly: this.nestConfigService.get<string>('APP_READONLY') === 'true',
      server: {
        port: Number(this.nestConfigService.get<string>('PORT') ?? 3200),
        cors: this.parseCors(this.nestConfigService.get<string>('APP_CORS')),
      },
    };
  }

  private parseCors(value: string | undefined): string[] {
    if (!value) {
      return [];
    }

    return value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
}
