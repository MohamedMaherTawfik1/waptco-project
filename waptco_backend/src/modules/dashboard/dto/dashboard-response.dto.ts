import { ApiProperty } from '@nestjs/swagger';
import type { EnquiryStatus } from '../../enquiries/entities/enquiry.entity';
import type { ActivityLogService } from '../../activity-log/activity-log.service';

export class DashboardCardsDto {
  @ApiProperty() newEnquiries!: number;
  @ApiProperty() enquiriesLast30Days!: number;
  @ApiProperty({ example: '2026-10-17' }) enquiriesSince!: string;
  @ApiProperty() publishedResources!: number;
  @ApiProperty() resourcesWithoutEnglishFile!: number;
  @ApiProperty() publishedPartners!: number;
  @ApiProperty() technologyCategories!: number;
}

export class ArabicIndicatorDto {
  @ApiProperty({ enum: ['available', 'unavailable'] })
  status!: 'available' | 'unavailable';
  @ApiProperty({ nullable: true, type: Number })
  missing!: number | null;
}

export class ArabicIndicatorsDto {
  @ApiProperty({ type: ArabicIndicatorDto }) settings!: ArabicIndicatorDto;
  @ApiProperty({ type: ArabicIndicatorDto }) resources!: ArabicIndicatorDto;
  @ApiProperty({ type: ArabicIndicatorDto })
  partnersTechnologies!: ArabicIndicatorDto;
  @ApiProperty({ type: ArabicIndicatorDto })
  chemicalCatalogue!: ArabicIndicatorDto;
  @ApiProperty({ type: ArabicIndicatorDto }) pagesHome!: ArabicIndicatorDto;
  @ApiProperty({ type: ArabicIndicatorDto }) solutions!: ArabicIndicatorDto;
  @ApiProperty({ type: ArabicIndicatorDto })
  industriesApplications!: ArabicIndicatorDto;
  @ApiProperty({ type: ArabicIndicatorDto }) seo!: ArabicIndicatorDto;
}

export class DashboardEnquiryDto {
  @ApiProperty() reference!: string;
  @ApiProperty() type!: string;
  @ApiProperty({ nullable: true, type: String }) typeId!: string | null;
  @ApiProperty({ type: Object }) typeName!: { en: string; ar: string | null };
  @ApiProperty() fullName!: string;
  @ApiProperty() organisation!: string;
  @ApiProperty() email!: string;
  @ApiProperty({ nullable: true, type: String }) telephone!: string | null;
  @ApiProperty({ nullable: true, type: String }) countryCity!: string | null;
  @ApiProperty() message!: string;
  @ApiProperty({ nullable: true, type: String }) technicalDetails!:
    string | null;
  @ApiProperty({ enum: ['EN', 'AR'] }) language!: 'EN' | 'AR';
  @ApiProperty({ enum: ['New', 'Reviewed', 'Closed'] }) status!: EnquiryStatus;
  @ApiProperty({ type: String, format: 'date-time' }) receivedAt!: Date;
}

export class DashboardActivityDto {
  @ApiProperty() id!: string;
  @ApiProperty() type!: Awaited<
    ReturnType<ActivityLogService['recent']>
  >[number]['type'];
  @ApiProperty({ type: String, format: 'date-time' }) occurredAt!: Date;
  @ApiProperty() adminId!: string;
  @ApiProperty() adminName!: string;
  @ApiProperty({ nullable: true, type: String }) itemId!: string | null;
  @ApiProperty({ nullable: true, type: String }) itemType!: string | null;
  @ApiProperty({ nullable: true, type: String }) itemName!: string | null;
  @ApiProperty({ nullable: true, type: String }) enquiryReference!:
    string | null;
  @ApiProperty({ nullable: true, type: String })
  enquiryStatus!: string | null;
  @ApiProperty() description!: string;
}

export class DashboardResponseDto {
  @ApiProperty({ type: DashboardCardsDto }) cards!: DashboardCardsDto;
  @ApiProperty({ type: ArabicIndicatorsDto }) arabic!: ArabicIndicatorsDto;
  @ApiProperty({
    type: [DashboardEnquiryDto],
    description: 'Latest five enquiry objects, newest first.',
  })
  latestEnquiries!: DashboardEnquiryDto[];
  @ApiProperty({
    type: [DashboardActivityDto],
    description: 'Latest five activity objects, newest first.',
  })
  recentActivity!: DashboardActivityDto[];
}

export class DashboardEnvelopeDto {
  @ApiProperty({ type: DashboardResponseDto }) data!: DashboardResponseDto;
}
