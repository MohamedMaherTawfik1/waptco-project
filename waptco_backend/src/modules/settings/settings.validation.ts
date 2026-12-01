import * as Joi from 'joi';
import { isEmail, isUUID } from 'class-validator';
import { randomUUID } from 'crypto';
import { SettingsPayload, EnquiryType } from './settings.types';

const localeRequired = Joi.object({
  en: Joi.string().trim().required().messages({
    'any.required': 'English text is required.',
    'string.empty': 'English text is required.',
  }),
  ar: Joi.string().trim().required().messages({
    'any.required': 'Arabic text is required.',
    'string.empty': 'Arabic text is required.',
  }),
}).required();
const localeOptional = Joi.object({
  en: Joi.string().allow('').required(),
  ar: Joi.string().allow('').required(),
}).required();
const https = Joi.string()
  .allow('')
  .custom((v: string, h) => {
    if (!v) return v;
    try {
      const u = new URL(v);
      if (
        v.startsWith('https://') &&
        v === v.trim() &&
        u.protocol === 'https:' &&
        u.hostname &&
        !u.username &&
        !u.password
      )
        return v;
    } catch {
      return h.error('any.custom', {
        message: 'Enter a full URL starting with https://.',
      });
    }
    return h.error('any.custom', {
      message: 'Enter a full URL starting with https://.',
    });
  });
const schema = Joi.object({
  branding: Joi.object({
    headerLogo: Joi.string().allow(null).required(),
    footerLogo: Joi.string().allow(null).required(),
    favicon: Joi.string().allow(null).required(),
    defaultShareImage: Joi.string().allow(null).required(),
  }).required(),
  contactInfo: Joi.object({
    headOffice: localeRequired,
    businessHours: localeRequired,
    phone: Joi.string()
      .allow('')
      .custom((v: string, h) =>
        !v ||
        (/^\+?966[\d ]+$/.test(v) &&
          /^\+?966\d{8,12}$/.test(v.replace(/ /g, '')))
          ? v
          : h.error('any.custom', {
              message:
                'Phone must start with +966 or 966, followed by the number (e.g. +966 13 000 0000).',
            }),
      ),
    publicEmail: Joi.string()
      .allow('')
      .custom((v: string, h) =>
        !v || isEmail(v)
          ? v
          : h.error('any.custom', { message: 'Enter a valid email address.' }),
      ),
    mapLink: https.required(),
  }).required(),
  socialLinks: Joi.object({
    linkedin: https.required(),
    x: https.required(),
    instagram: https.required(),
    youtube: https.required(),
    facebook: https.required(),
  }).required(),
  footer: Joi.object({
    tagline: localeRequired,
    enquiriesText: localeOptional,
    copyright: localeRequired,
  }).required(),
  enquiryTypes: Joi.array()
    .min(1)
    .max(8)
    .messages({
      'array.min': 'Keep at least 1.',
      'array.max': 'Keep at most 8.',
    })
    .items(
      Joi.object({
        id: Joi.string().uuid().optional(),
        slug: Joi.string().max(120).allow('').optional(),
        name: localeRequired.keys({
          en: Joi.string().trim().max(120).required().messages({
            'any.required': 'Required.',
            'string.empty': 'Required.',
          }),
          ar: Joi.string().trim().max(120).required().messages({
            'any.required': 'Arabic text is required.',
            'string.empty': 'Arabic text is required.',
          }),
        }),
        description: localeRequired,
      }).required(),
    )
    .required(),
  notifications: Joi.object({
    emails: Joi.array()
      .min(1)
      .max(5)
      .messages({
        'array.min': 'Add at least 1 item.',
        'array.max': 'Keep at most 5.',
      })
      .items(
        Joi.string()
          .required()
          .messages({
            'string.empty': 'Fill in or remove empty rows.',
            'any.required': 'Fill in or remove empty rows.',
          })
          .custom((v: string, h) =>
            isEmail(v)
              ? v
              : h.error('any.custom', {
                  message: 'One of the email addresses is not valid.',
                }),
          ),
      )
      .required(),
  }).required(),
}).required();
export function validateSettings(
  input: unknown,
  existing: SettingsPayload,
  uploaded: Set<string>,
): { value?: SettingsPayload; errors: Record<string, string[]> } {
  const errors: Record<string, string[]> = {};
  const add = (path: string, msg: string) => {
    (errors[path] ??= []).push(msg);
  };
  const result = schema.validate(input, {
    abortEarly: false,
    allowUnknown: false,
    convert: false,
  });
  for (const detail of result.error?.details ?? [])
    add(
      detail.path.join('.') || '_form',
      String(detail.context?.message ?? detail.message),
    );
  if (!result.value || typeof result.value !== 'object') return { errors };
  const value = result.value as SettingsPayload;
  const optionalText = value.footer?.enquiriesText;
  if (
    typeof optionalText?.en === 'string' &&
    typeof optionalText?.ar === 'string' &&
    optionalText.en.trim() &&
    !optionalText.ar.trim()
  )
    add('footer.enquiriesText.ar', 'Arabic text is required.');
  if (value.branding && existing.branding)
    for (const key of [
      'headerLogo',
      'footerLogo',
      'favicon',
      'defaultShareImage',
    ] as const) {
      const v = value.branding[key];
      if (!uploaded.has(key) && v !== null && v !== existing.branding[key])
        add(`branding.${key}`, 'Only the current image can be retained.');
      if (key !== 'favicon' && !v && !uploaded.has(key))
        add(`branding.${key}`, 'Image is required.');
    }
  if (Array.isArray(value.enquiryTypes)) {
    const old = new Map(existing.enquiryTypes.map((x) => [x.id, x]));
    const seenId = new Set<string>(),
      seenSlug = new Set<string>();
    value.enquiryTypes = value.enquiryTypes.map((raw, i): EnquiryType => {
      if (!raw || typeof raw !== 'object') return raw;
      let id = raw.id,
        slug = raw.slug;
      if (id && (!isUUID(id) || !old.has(id) || seenId.has(id)))
        add(`enquiryTypes.${i}.id`, 'Invalid or repeated type ID.');
      if (!id) id = randomUUID();
      seenId.add(id);
      if (slug === undefined)
        slug =
          old.get(id)?.slug ??
          (typeof raw.name?.en === 'string'
            ? raw.name.en
                .toLowerCase()
                .trim()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/^-+|-+$/g, '')
            : '');
      if (!slug) add(`enquiryTypes.${i}.slug`, 'Required.');
      else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))
        add(
          `enquiryTypes.${i}.slug`,
          'Use lowercase letters, numbers and hyphens only (e.g. technical-support).',
        );
      else if (seenSlug.has(slug))
        add(`enquiryTypes.${i}.slug`, 'This slug is used by another item.');
      seenSlug.add(slug);
      return { ...raw, id, slug };
    });
  }
  return { value, errors };
}
export function missingArabic(v: SettingsPayload): number {
  const list = [
    v.contactInfo.headOffice,
    v.contactInfo.businessHours,
    v.footer.tagline,
    v.footer.enquiriesText,
    v.footer.copyright,
    ...v.enquiryTypes.flatMap((t) => [t.name, t.description]),
  ];
  return list.filter((x) => x?.en?.trim() && !x.ar?.trim()).length;
}
