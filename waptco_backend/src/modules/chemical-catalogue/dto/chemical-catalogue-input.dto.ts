import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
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
import {
  AVAILABILITIES,
  Availability,
} from '../entities/chemical-catalogue-row.entity';
export class CatalogueTextDto {
  @IsOptional() @IsString() @MaxLength(255) en?: string;
  @IsOptional() @IsString() @MaxLength(255) ar?: string;
}
export class ChemicalCatalogueInputDto {
  @IsObject({ message: 'English text is required.' })
  @ValidateNested()
  @Type(() => CatalogueTextDto)
  category!: CatalogueTextDto;
  @IsArray({ message: 'Add at least 1 item.' })
  @ArrayMinSize(1, { message: 'Add at least 1 item.' })
  @IsObject({ each: true, message: 'Fill in or remove empty rows.' })
  @ValidateNested({ each: true })
  @Type(() => CatalogueTextDto)
  families!: CatalogueTextDto[];
  @IsIn(AVAILABILITIES, { message: 'Please select an option.' })
  availability!: Availability;
  @IsDefined({ message: 'Order is required.' })
  @IsInt({ message: 'Enter a whole number, 1 or more.' })
  @Min(1, { message: 'Enter a whole number, 1 or more.' })
  order!: number;
}
