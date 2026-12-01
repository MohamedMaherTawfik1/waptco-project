import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActivityLogModule } from '../activity-log/activity-log.module';
import { EnquiryTypeIdentity } from './entities/enquiry-type-identity.entity';
import { SettingsMediaService } from './settings-media.service';
import {
  SettingsController,
  PublicSettingsController,
} from './settings.controller';
import { SettingsEntity } from './entities/settings.entity';
import { SettingsService } from './settings.service';
@Module({
  imports: [
    TypeOrmModule.forFeature([SettingsEntity, EnquiryTypeIdentity]),
    ActivityLogModule,
  ],
  controllers: [SettingsController, PublicSettingsController],
  providers: [SettingsService, SettingsMediaService],
  exports: [SettingsService],
})
export class SettingsModule {}
