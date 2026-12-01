import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActivityLogModule } from '../activity-log/activity-log.module';
import { ResourceCategoryEntity } from './entities/resource-category.entity';
import { ResourceEntity } from './entities/resource.entity';
import { ResourceStorageService } from './resource-storage.service';
import {
  ResourcesController,
  PublicResourcesController,
} from './resources.controller';
import { ResourcesService } from './resources.service';
@Module({
  imports: [
    TypeOrmModule.forFeature([ResourceEntity, ResourceCategoryEntity]),
    ActivityLogModule,
  ],
  controllers: [ResourcesController, PublicResourcesController],
  providers: [ResourcesService, ResourceStorageService],
  exports: [ResourcesService, ResourceStorageService],
})
export class ResourcesModule {}
