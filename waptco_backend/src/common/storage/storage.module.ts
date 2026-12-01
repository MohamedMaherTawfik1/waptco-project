import { Global, Module } from '@nestjs/common';
import { DiskStorageService } from './disk-storage.service';

@Global()
@Module({
  providers: [DiskStorageService],
  exports: [DiskStorageService],
})
export class StorageModule {}
