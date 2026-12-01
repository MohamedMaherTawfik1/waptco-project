import {
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { Transform } from 'class-transformer';
const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;
export class CreateEnquiryDto {
  @Transform(trim) @IsString() @IsNotEmpty() @MaxLength(120) type!: string;
  @Transform(trim) @IsString() @IsNotEmpty() @MaxLength(160) fullName!: string;
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  organisation!: string;
  @Transform(trim) @IsEmail() @MaxLength(255) email!: string;
  @IsOptional() @Transform(trim) @IsString() @MaxLength(40) telephone?: string;
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(200)
  countryCity?: string;
  @Transform(trim) @IsString() @IsNotEmpty() @MaxLength(20000) message!: string;
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(20000)
  technicalDetails?: string;
  @IsIn(['EN', 'AR']) language!: 'EN' | 'AR';
}
