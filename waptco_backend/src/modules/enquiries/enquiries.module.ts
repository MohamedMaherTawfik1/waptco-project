import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActivityLogModule } from '../activity-log/activity-log.module';
import { SettingsModule } from '../settings/settings.module';
import { SettingsService } from '../settings/settings.service';
import { SmtpEnquiryNotifier } from './smtp-enquiry-notifier';
import {
  EnquiriesController,
  PublicEnquiriesController,
} from './enquiries.controller';
import { EnquiriesService } from './enquiries.service';
import { ENQUIRY_NOTIFIER, ENQUIRY_SETTINGS } from './enquiry-integrations';
import { EnquiryEntity } from './entities/enquiry.entity';
import { PagesHomeModule } from '../pages-home/pages-home.module';
@Module({
  imports: [
    TypeOrmModule.forFeature([EnquiryEntity]),
    ActivityLogModule,
    SettingsModule,
    PagesHomeModule,
  ],
  controllers: [EnquiriesController, PublicEnquiriesController],
  providers: [
    EnquiriesService,
    { provide: ENQUIRY_SETTINGS, useExisting: SettingsService },
    { provide: ENQUIRY_NOTIFIER, useClass: SmtpEnquiryNotifier },
  ],
  exports: [EnquiriesService],
})
export class EnquiriesModule {}
