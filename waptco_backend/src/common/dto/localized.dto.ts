import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class LocalizedRequiredDto {
  @ApiProperty({ example: 'English text' })
  @IsString()
  en!: string;

  @ApiProperty({ example: 'النص بالعربية' })
  @IsString()
  ar!: string;
}

export class LocalizedOptionalDto {
  @ApiPropertyOptional({ example: 'English text' })
  @IsOptional()
  @IsString()
  en?: string;

  @ApiPropertyOptional({ example: 'النص بالعربية' })
  @IsOptional()
  @IsString()
  ar?: string;
}
