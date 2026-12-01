import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
export const TRASH_TYPES = [
  'enquiry',
  'resource',
  'resource-category',
  'partner',
  'technology-category',
  'chemical-catalogue',
  'admin',
] as const;
export type TrashType = (typeof TRASH_TYPES)[number];
export const MODULES = [
  'Enquiries',
  'Resources',
  'Resource categories',
  'Partners & Technologies',
  'Technology categories',
  'Chemical Catalogue',
  'Admins',
] as const;
export class TrashQueryDto {
  @IsOptional() @IsString() @MaxLength(400) q?: string;
  @IsOptional() @IsIn(MODULES) module?: (typeof MODULES)[number];
}
