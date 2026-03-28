import { Module } from '@nestjs/common';
import { ConfigModule } from './config/config.module';
import { FilesModule } from './files/files.module';
import { MetaModule } from './meta/meta.module';
import { PreviewModule } from './preview/preview.module';

@Module({
  imports: [ConfigModule, FilesModule, MetaModule, PreviewModule],
})
export class AppModule {}
