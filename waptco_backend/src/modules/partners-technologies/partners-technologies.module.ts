import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActivityLogModule } from '../activity-log/activity-log.module';
import { SettingsMediaService } from '../settings/settings-media.service';
import { PartnerEntity } from './entities/partner.entity';
import { TechnologyCategoryEntity } from './entities/technology-category.entity';
import { PartnersMediaService } from './partners-media.service';
import {
  PartnersTechnologiesController,
  PublicPartnersTechnologiesController,
} from './partners-technologies.controller';
import { PartnersTechnologiesService } from './partners-technologies.service';
@Module({
  imports: [
    TypeOrmModule.forFeature([PartnerEntity, TechnologyCategoryEntity]),
    ActivityLogModule,
  ],
  controllers: [
    PartnersTechnologiesController,
    PublicPartnersTechnologiesController,
  ],
  providers: [
    PartnersTechnologiesService,
    PartnersMediaService,
    SettingsMediaService,
  ],
  exports: [PartnersTechnologiesService, PartnersMediaService],
})
export class PartnersTechnologiesModule {}
