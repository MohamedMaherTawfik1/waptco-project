/* eslint-disable no-control-regex */
import { HttpStatus } from '@nestjs/common';
import { AppException } from '../../common/errors/app.exception';
import { Localized, SolutionInputDto } from './dto/solution-input.dto';
import { SolutionKey } from './solutions.defaults';

type Obj = Record<string, unknown>;
const object = (v: unknown): Obj =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : {};

export const SOLUTION_LIMITS = {
  name: 100,
  shortName: 20,
  menuLabel: 20,
  cardTag: 16,
  shortDescription: 200,
  sectionHeading: 120,
  fullDescription: 5000,
  note: 500,
  imageBadgeTitle: 100,
  imageBadgeSubtitle: 160,
  linkLabel: 80,
  link: 2048,
  technology: 200,
  productCategory: 120,
  subType: 120,
  supportTitle: 120,
  supportDescription: 1000,
} as const;

export function validSolutionLink(value: string): boolean {
  if (!value || /[\u0000-\u0020\u007f\\]/.test(value)) return false;
  try {
    if (value.startsWith('/') && !value.startsWith('//')) {
      const path = value.split(/[?#]/, 1)[0];
      const decoded = decodeURIComponent(path);
      return (
        !decoded.startsWith('//') &&
        !decoded.includes('\\') &&
        !/[\u0000-\u001f\u007f]/.test(decoded) &&
        !decoded
          .split('/')
          .some((segment) => segment === '.' || segment === '..')
      );
    }
    const u = new URL(value);
    return (
      value.startsWith('https://') &&
      u.protocol === 'https:' &&
      !!u.hostname &&
      !u.username &&
      !u.password
    );
  } catch {
    return false;
  }
}
export function validateSolution(
  key: SolutionKey,
  raw: unknown,
  existingImage: string | null,
  hasFile: boolean,
): SolutionInputDto {
  const input = object(raw),
    errors: Record<string, string[]> = {};
  const err = (field: string, message: string) => {
    (errors[field] ??= []).push(message);
  };
  const localized = (
    value: unknown,
    field: string,
    required = false,
    max?: number,
    list = false,
  ): Localized => {
    const src = object(value);
    if (
      value !== undefined &&
      (value === null || typeof value !== 'object' || Array.isArray(value))
    )
      err(field, 'Expected localized text.');
    if (src.en !== undefined && typeof src.en !== 'string')
      err(`${field}.en`, 'Expected text.');
    if (src.ar !== undefined && typeof src.ar !== 'string')
      err(`${field}.ar`, 'Expected text.');
    const en = typeof src.en === 'string' ? src.en.trim() : '';
    const ar = typeof src.ar === 'string' ? src.ar.trim() : '';
    if (required && !en)
      err(
        `${field}.en`,
        list ? 'Fill in or remove empty rows.' : 'English text is required.',
      );
    if ((required || en) && !ar)
      err(
        `${field}.ar`,
        list
          ? 'Arabic text is required for every item.'
          : 'Arabic text is required.',
      );
    if (max && en.length > max)
      err(`${field}.en`, `Maximum ${max} characters.`);
    if (max && ar.length > max)
      err(`${field}.ar`, `Maximum ${max} characters.`);
    return { en, ar };
  };
  const links = (value: unknown, field: string) => {
    if (!Array.isArray(value)) {
      err(field, 'Expected a list.');
      return [];
    }
    if (value.length > 2) err(field, 'Maximum 2 items.');
    return value.map((entry: unknown, i: number) => {
      const item = object(entry),
        label = localized(
          item.label,
          `${field}.${i}.label`,
          true,
          SOLUTION_LIMITS.linkLabel,
        );
      const link = typeof item.link === 'string' ? item.link.trim() : '';
      if (!link) err(`${field}.${i}.link`, 'Required.');
      else if (link.length > SOLUTION_LIMITS.link)
        err(
          `${field}.${i}.link`,
          `Maximum ${SOLUTION_LIMITS.link} characters.`,
        );
      else if (!validSolutionLink(link))
        err(
          `${field}.${i}.link`,
          'Enter a path starting with / or a full URL starting with https://',
        );
      return { label, link };
    });
  };
  const list = (v: unknown, field: string, minimum: boolean): unknown[] => {
    if (!Array.isArray(v)) {
      err(field, 'Expected a list.');
      return [];
    }
    if (minimum && !v.length) err(field, 'Add at least 1 item.');
    return v;
  };
  const image = input.image;
  if (!hasFile && (!image || image !== existingImage))
    err(
      'image',
      !image ? 'Image is required.' : 'Only the current image can be retained.',
    );
  if (hasFile && image != null && image !== existingImage)
    err('image', 'Only the current image can be retained.');
  const badge = object(input.imageBadge);
  const out: SolutionInputDto = {
    name: localized(input.name, 'name', true, SOLUTION_LIMITS.name),
    sectionHeading: localized(
      input.sectionHeading,
      'sectionHeading',
      true,
      SOLUTION_LIMITS.sectionHeading,
    ),
    shortName: localized(
      input.shortName,
      'shortName',
      true,
      SOLUTION_LIMITS.shortName,
    ),
    menuLabel: localized(
      input.menuLabel,
      'menuLabel',
      true,
      SOLUTION_LIMITS.menuLabel,
    ),
    cardTag: localized(
      input.cardTag,
      'cardTag',
      false,
      SOLUTION_LIMITS.cardTag,
    ),
    shortDescription: localized(
      input.shortDescription,
      'shortDescription',
      true,
      SOLUTION_LIMITS.shortDescription,
    ),
    fullDescription: localized(
      input.fullDescription,
      'fullDescription',
      true,
      SOLUTION_LIMITS.fullDescription,
    ),
    note: localized(input.note, 'note', false, SOLUTION_LIMITS.note),
    imageBadge: {
      title: localized(
        badge.title,
        'imageBadge.title',
        false,
        SOLUTION_LIMITS.imageBadgeTitle,
      ),
      subtitle: localized(
        badge.subtitle,
        'imageBadge.subtitle',
        false,
        SOLUTION_LIMITS.imageBadgeSubtitle,
      ),
    },
    buttons: links(input.buttons, 'buttons'),
    homeCardLinks: links(input.homeCardLinks, 'homeCardLinks'),
    image: existingImage,
  };
  if (key === 'technologies')
    out.technologies = list(input.technologies, 'technologies', true).map(
      (v, i) =>
        localized(
          v,
          `technologies.${i}`,
          true,
          SOLUTION_LIMITS.technology,
          true,
        ),
    );
  if (key === 'chemicals')
    out.productCategories = list(
      input.productCategories,
      'productCategories',
      true,
    ).map((v, i) => {
      const category = object(v),
        field = `productCategories.${i}`;
      return {
        name: localized(
          category.name,
          `${field}.name`,
          true,
          SOLUTION_LIMITS.productCategory,
        ),
        subTypes: list(category.subTypes, `${field}.subTypes`, true).map(
          (s, n) =>
            localized(
              s,
              `${field}.subTypes.${n}`,
              true,
              SOLUTION_LIMITS.subType,
              true,
            ),
        ),
      };
    });
  if (key === 'support')
    out.supportSteps = list(input.supportSteps, 'supportSteps', false).map(
      (v, i) => {
        const step = object(v);
        return {
          title: localized(
            step.title,
            `supportSteps.${i}.title`,
            true,
            SOLUTION_LIMITS.supportTitle,
          ),
          description: localized(
            step.description,
            `supportSteps.${i}.description`,
            true,
            SOLUTION_LIMITS.supportDescription,
          ),
        };
      },
    );
  if (Object.keys(errors).length)
    throw new AppException('VALIDATION_ERROR', HttpStatus.BAD_REQUEST, errors);
  return out;
}
export function missingSolutionArabic(content: unknown): number {
  let count = 0;
  const visit = (value: unknown): void => {
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }
    if (!value || typeof value !== 'object') return;
    const entry = value as Obj;
    if ('en' in entry && 'ar' in entry) {
      if (
        typeof entry.en === 'string' &&
        entry.en.trim() &&
        (typeof entry.ar !== 'string' || !entry.ar.trim())
      )
        count++;
      return;
    }
    Object.values(entry).forEach(visit);
  };
  visit(content);
  return count;
}
