import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActivityLogModule } from '../activity-log/activity-log.module';
import { SolutionsModule } from '../solutions/solutions.module';
import { IndustriesModule } from '../industries/industries.module';
import { ResourcesModule } from '../resources/resources.module';
import { PartnersTechnologiesModule } from '../partners-technologies/partners-technologies.module';
import { SettingsModule } from '../settings/settings.module';
import { SettingsMediaService } from '../settings/settings-media.service';
import { SolutionsMediaService } from '../solutions/solutions-media.service';
import { PagesHomeEntity } from './entities/pages-home.entity';
import {
  PagesHomeController,
  PublicPagesHomeController,
} from './pages-home.controller';
import { PagesHomeService } from './pages-home.service';
@Module({
  imports: [
    TypeOrmModule.forFeature([PagesHomeEntity]),
    ActivityLogModule,
    SolutionsModule,
    IndustriesModule,
    ResourcesModule,
    PartnersTechnologiesModule,
    SettingsModule,
  ],
  controllers: [PagesHomeController, PublicPagesHomeController],
  providers: [PagesHomeService, SolutionsMediaService, SettingsMediaService],
  exports: [PagesHomeService],
})
export class PagesHomeModule {}
