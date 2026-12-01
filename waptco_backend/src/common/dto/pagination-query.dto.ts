import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

/** Shared optional list filters — all query params are optional in Swagger. */
export class PaginationQueryDto {
  @ApiPropertyOptional({
    required: false,
    example: '1',
    default: '1',
    description: 'Optional. Leave empty for page 1.',
  })
  @IsOptional()
  @IsString()
  page?: string;

  @ApiPropertyOptional({
    required: false,
    example: '20',
    default: '20',
    description: 'Optional. Leave empty for default page size (20).',
  })
  @IsOptional()
  @IsString()
  perPage?: string;

  @ApiPropertyOptional({
    required: false,
    example: '20',
    description:
      'Optional alias for perPage. Leave empty to use perPage or default.',
  })
  @IsOptional()
  @IsString()
  limit?: string;

  @ApiPropertyOptional({
    required: false,
    example: 'search',
    description: 'Optional free-text search. Leave empty to skip.',
  })
  @IsOptional()
  @IsString()
  q?: string;
}

export class TrashableListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    required: false,
    example: 'false',
    description:
      'Optional. Leave empty for active rows. Pass true or 1 for trash.',
  })
  @IsOptional()
  @IsString()
  trashed?: string;
}
