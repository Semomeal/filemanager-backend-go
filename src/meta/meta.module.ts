import { Module } from '@nestjs/common';
import { StorageModule } from '../common/storage/storage.module';
import { MetaController } from './meta.controller';
import { MetaService } from './meta.service';

@Module({
  imports: [StorageModule],
  controllers: [MetaController],
  providers: [MetaService],
})
export class MetaModule {}
