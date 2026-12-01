import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDefined,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
export class TextDto {
  @IsOptional() @IsString() @MaxLength(10000) en?: string;
  @IsOptional() @IsString() @MaxLength(10000) ar?: string;
}
export class CategoryInputDto {
  @IsObject({ message: 'English text is required.' })
  @ValidateNested()
  @Type(() => TextDto)
  name!: TextDto;
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => TextDto)
  description?: TextDto;
  @IsDefined({ message: 'Order is required.' })
  @IsInt({ message: 'Enter a whole number, 1 or more.' })
  @Min(1, { message: 'Enter a whole number, 1 or more.' })
  order!: number;
}
export class PartnerInputDto extends CategoryInputDto {
  @IsObject({ message: 'English text is required.' })
  @ValidateNested()
  @Type(() => TextDto)
  sector!: TextDto;
  @IsIn(['Group company', 'Authorised partner', 'Technology partner'], {
    message: 'Please select an option.',
  })
  relationshipType!: Relationship;
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => TextDto)
  group?: TextDto;
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => TextDto)
  basedIn?: TextDto;
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => TextDto)
  linkLabel?: TextDto;
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => TextDto)
  sourceNote?: TextDto;
  @IsOptional() @IsString() @MaxLength(2048) externalLink?: string | null;
  @IsOptional() @IsBoolean() published?: boolean;
  @IsOptional() @IsBoolean() showInHero?: boolean;
}
import { Relationship } from '../entities/partner.entity';
export class PartnerQueryDto {
  @IsOptional() @IsString() @MaxLength(255) q?: string;
  @IsOptional()
  @IsIn(['Group company', 'Authorised partner', 'Technology partner'])
  relationshipType?: Relationship;
}
export class LanguageQueryDto {
  @IsOptional() @IsIn(['en', 'ar']) lang?: 'en' | 'ar';
}
