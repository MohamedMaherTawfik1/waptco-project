import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
export class ResourceQueryDto {
  @IsOptional() @IsString() @MaxLength(255) q?: string;
  @IsOptional() @IsUUID() categoryId?: string;
}
export class PublicResourceQueryDto {
  @IsOptional() @IsString() @MaxLength(160) category?: string;
}
