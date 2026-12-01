import {
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ENQUIRY_STATUSES, EnquiryStatus } from '../entities/enquiry.entity';
export class EnquiryQueryDto {
  @IsOptional() @IsString() @MaxLength(255) q?: string;
  @IsOptional() @IsString() @MaxLength(127) type?: string;
  @IsOptional() @IsIn(ENQUIRY_STATUSES) status?: EnquiryStatus;
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString({ strict: true })
  from?: string;
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString({ strict: true })
  to?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
}
export class EnquiryStatusDto {
  @IsIn(ENQUIRY_STATUSES) status!: EnquiryStatus;
}
