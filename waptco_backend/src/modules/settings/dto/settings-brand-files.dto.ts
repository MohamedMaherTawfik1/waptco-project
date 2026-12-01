import type { BrandField } from '../settings-media.service';

/** Named multipart file fields supplied alongside the settings payload. */
export type SettingsBrandFilesDto = Partial<
  Record<BrandField, Express.Multer.File[]>
>;
