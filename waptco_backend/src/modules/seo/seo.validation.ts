import { HttpStatus } from '@nestjs/common';
import { AppException } from '../../common/errors/app.exception';
import { Localized } from '../solutions/dto/solution-input.dto';
import { SeoInputDto } from './dto/seo-input.dto';
const suffix = ' | WAPTCO';
export function baseTitle(value: string): string {
  let result = value.trim();
  while (result.endsWith(suffix))
    result = result.slice(0, -suffix.length).trimEnd();
  return result;
}
export function fullTitle(value: string) {
  const base = baseTitle(value);
  return base ? base + suffix : '';
}
export function missingSeoArabic(value: SeoInputDto): number {
  return (
    Number(!value.metaTitle.ar?.trim()) +
    Number(!value.metaDescription.ar?.trim())
  );
}
export function validateSeo(
  raw: unknown,
  existingImage: string | null,
): SeoInputDto {
  const input =
    raw && typeof raw === 'object' && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};
  const errors: Record<string, string[]> = {};
  const error = (field: string, message: string) => {
    (errors[field] ??= []).push(message);
  };
  const localized = (
    value: unknown,
    field: string,
    max: number,
    title = false,
  ): Localized => {
    const obj =
      value && typeof value === 'object' && !Array.isArray(value)
        ? (value as Record<string, unknown>)
        : {};
    const result = { en: '', ar: '' };
    for (const lang of ['en', 'ar'] as const) {
      const v = obj[lang];
      if (v !== undefined && typeof v !== 'string')
        error(`${field}.${lang}`, 'Expected text.');
      let text = typeof v === 'string' ? v.trim() : '';
      if (title) text = baseTitle(text);
      if (!text)
        error(
          `${field}.${lang}`,
          lang === 'en'
            ? 'English text is required.'
            : 'Arabic text is required.',
        );
      if (Array.from(text).length > max)
        error(`${field}.${lang}`, `Maximum ${max} characters.`);
      result[lang] = text;
    }
    return result;
  };
  const image = input.image;
  if (image !== undefined && image !== null && image !== existingImage)
    error('image', 'Only the current image can be retained.');
  const result = {
    metaTitle: localized(input.metaTitle, 'metaTitle', 51, true),
    metaDescription: localized(input.metaDescription, 'metaDescription', 160),
    image: image === null ? null : existingImage,
  };
  if (Object.keys(errors).length)
    throw new AppException('VALIDATION_ERROR', HttpStatus.BAD_REQUEST, errors);
  return result;
}
