import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActivityLogModule } from '../activity-log/activity-log.module';
import { SettingsMediaService } from '../settings/settings-media.service';
import { SolutionsMediaService } from '../solutions/solutions-media.service';
import { IndustryEntity } from './entities/industry.entity';
import {
  IndustriesController,
  PublicIndustriesController,
} from './industries.controller';
import { IndustriesService } from './industries.service';
@Module({
  imports: [TypeOrmModule.forFeature([IndustryEntity]), ActivityLogModule],
  controllers: [IndustriesController, PublicIndustriesController],
  providers: [IndustriesService, SolutionsMediaService, SettingsMediaService],
  exports: [IndustriesService],
})
export class IndustriesModule {}
