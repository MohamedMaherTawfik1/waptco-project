import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActivityLogModule } from '../activity-log/activity-log.module';
import { SettingsMediaService } from '../settings/settings-media.service';
import { SettingsModule } from '../settings/settings.module';
import { SolutionsMediaService } from '../solutions/solutions-media.service';
import { SeoPageEntity } from './entities/seo-page.entity';
import {
  CrawlerController,
  PublicSeoController,
  SeoController,
} from './seo.controller';
import { SeoService } from './seo.service';
@Module({
  imports: [
    TypeOrmModule.forFeature([SeoPageEntity]),
    ActivityLogModule,
    SettingsModule,
  ],
  controllers: [SeoController, PublicSeoController, CrawlerController],
  providers: [SeoService, SolutionsMediaService, SettingsMediaService],
  exports: [SeoService],
})
export class SeoModule {}
