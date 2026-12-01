import { HttpStatus } from '@nestjs/common';
import { AppException } from '../../common/errors/app.exception';
import { validSolutionLink } from '../solutions/solutions.validation';
import { Localized } from '../solutions/dto/solution-input.dto';
import {
  INDUSTRY_ICONS,
  IndustryIcon,
  IndustryInputDto,
} from './dto/industry-input.dto';

type Obj = Record<string, unknown>;
const object = (value: unknown): Obj =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Obj)
    : {};
export function validateIndustry(
  input: unknown,
  existingImage: string | null,
  hasFile: boolean,
): IndustryInputDto {
  const src = object(input),
    errors: Record<string, string[]> = {};
  const error = (field: string, message: string) => {
    (errors[field] ??= []).push(message);
  };
  const localized = (
    value: unknown,
    field: string,
    required = false,
    mode: 'normal' | 'bullet' | 'highlight' = 'normal',
    max?: number,
  ): Localized => {
    const v = object(value);
    if (
      value !== undefined &&
      (value === null || typeof value !== 'object' || Array.isArray(value))
    )
      error(field, 'Expected localized text.');
    if (v.en !== undefined && typeof v.en !== 'string')
      error(`${field}.en`, 'Expected text.');
    if (v.ar !== undefined && typeof v.ar !== 'string')
      error(`${field}.ar`, 'Expected text.');
    const en = typeof v.en === 'string' ? v.en.trim() : '',
      ar = typeof v.ar === 'string' ? v.ar.trim() : '';
    if (required && !en)
      error(
        `${field}.en`,
        mode === 'bullet'
          ? 'Fill in or remove empty rows.'
          : mode === 'highlight'
            ? 'Required.'
            : 'English text is required.',
      );
    if ((required || en) && !ar)
      error(
        `${field}.ar`,
        mode === 'bullet'
          ? 'Arabic text is required for every item.'
          : 'Arabic text is required.',
      );
    if (max && en.length > max)
      error(`${field}.en`, `Maximum ${max} characters.`);
    if (max && ar.length > max)
      error(`${field}.ar`, `Maximum ${max} characters.`);
    return { en, ar };
  };
  const icon = (value: unknown, field: string): IndustryIcon => {
    if (value === undefined || value === null || value === '') return 'No icon';
    if (
      typeof value !== 'string' ||
      !(INDUSTRY_ICONS as readonly string[]).includes(value)
    ) {
      error(field, 'Please select a valid icon.');
      return 'No icon';
    }
    return value as IndustryIcon;
  };
  const list = (value: unknown, field: string): unknown[] => {
    if (!Array.isArray(value)) {
      error(field, 'Expected a list.');
      return [];
    }
    return value;
  };
  const bullets = list(src.bullets, 'industryDetails.bullets');
  if (!bullets.length) error('industryDetails.bullets', 'Add at least 1 item.');
  const highlights = list(src.highlights, 'tagAndHighlights.highlights');
  if (highlights.length > 2)
    error('tagAndHighlights.highlights', 'Maximum 2 items.');
  const buttonLink =
    typeof src.buttonLink === 'string' ? src.buttonLink.trim() : '';
  if (!buttonLink) error('homeTab.buttonLink', 'Button link is required.');
  else if (!validSolutionLink(buttonLink))
    error(
      'homeTab.buttonLink',
      'Enter a path starting with / or a full URL starting with https://',
    );
  if (!hasFile && (!src.image || src.image !== existingImage))
    error(
      'industryDetails.image',
      !src.image
        ? 'Image is required.'
        : 'Only the current image can be retained.',
    );
  if (hasFile && src.image != null && src.image !== existingImage)
    error('industryDetails.image', 'Only the current image can be retained.');
  const result: IndustryInputDto = {
    name: localized(src.name, 'industryDetails.name', true),
    sectionHeading: localized(
      src.sectionHeading,
      'industryDetails.sectionHeading',
      true,
    ),
    shortName: localized(
      src.shortName,
      'industryDetails.shortName',
      true,
      'normal',
      20,
    ),
    shortDescription: localized(
      src.shortDescription,
      'industryDetails.shortDescription',
      true,
    ),
    fullDescription: localized(
      src.fullDescription,
      'industryDetails.fullDescription',
      true,
    ),
    image: existingImage,
    bullets: bullets.map((item, i) =>
      localized(item, `industryDetails.bullets.${i}`, true, 'bullet'),
    ),
    tagIcon: icon(src.tagIcon, 'tagAndHighlights.tagIcon'),
    tag: localized(src.tag, 'tagAndHighlights.tag'),
    tagSubtitle: localized(src.tagSubtitle, 'tagAndHighlights.tagSubtitle'),
    highlights: highlights.map((entry, i) => {
      const h = object(entry),
        field = `tagAndHighlights.highlights.${i}`;
      return {
        icon: icon(h.icon, `${field}.icon`),
        value: localized(h.value, `${field}.value`, true, 'highlight'),
        label: localized(h.label, `${field}.label`, true, 'highlight'),
      };
    }),
    linkLabel: localized(src.linkLabel, 'homeTab.linkLabel', true),
    buttonLink,
  };
  if (Object.keys(errors).length)
    throw new AppException('VALIDATION_ERROR', HttpStatus.BAD_REQUEST, errors);
  return result;
}
