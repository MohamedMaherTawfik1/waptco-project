import {
  IsBoolean,
  IsDefined,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
export class RequiredTextDto {
  @IsString({ message: 'English text is required.' })
  @IsNotEmpty({ message: 'English text is required.' })
  @MaxLength(255)
  en!: string;
  @IsString({ message: 'Arabic text is required.' })
  @IsNotEmpty({ message: 'Arabic text is required.' })
  @MaxLength(255)
  ar!: string;
}
export class DescriptionDto {
  @IsOptional()
  @IsString()
  @MaxLength(180, { message: 'Maximum 180 characters.' })
  en?: string;
  @IsOptional()
  @IsString()
  @MaxLength(180, { message: 'Maximum 180 characters.' })
  ar?: string;
}
export class ResourceInputDto {
  @IsObject()
  @ValidateNested()
  @Type(() => RequiredTextDto)
  title!: RequiredTextDto;
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => DescriptionDto)
  description?: DescriptionDto;
  @IsUUID(undefined, { message: 'Please select an option.' })
  categoryId!: string;
  @IsOptional() @IsIn(['PDF', 'Listing']) format?: 'PDF' | 'Listing';
  @IsOptional()
  @IsInt({ message: 'Enter 1 or more.' })
  @Min(1, { message: 'Enter 1 or more.' })
  pages?: number | null;
  @IsOptional() @IsBoolean() featured?: boolean;
  @IsOptional() @IsIn(['Published', 'Hidden']) status?: 'Published' | 'Hidden';
  @IsDefined({ message: 'Order is required.' })
  @IsInt({ message: 'Enter a whole number, 1 or more.' })
  @Min(1, { message: 'Enter a whole number, 1 or more.' })
  order!: number;
  @IsOptional() @IsBoolean() removeEn?: boolean;
  @IsOptional() @IsBoolean() removeAr?: boolean;
}
export class CategoryInputDto {
  @IsObject()
  @ValidateNested()
  @Type(() => RequiredTextDto)
  name!: RequiredTextDto;
  @IsOptional() @IsString() @MaxLength(160) slug?: string;
  @IsDefined({ message: 'Order is required.' })
  @IsInt({ message: 'Enter a whole number, 1 or more.' })
  @Min(1, { message: 'Enter a whole number, 1 or more.' })
  order!: number;
}
