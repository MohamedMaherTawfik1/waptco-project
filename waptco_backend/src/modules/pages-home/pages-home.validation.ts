import { HttpStatus } from '@nestjs/common';
import { AppException } from '../../common/errors/app.exception';
import { validSolutionLink } from '../solutions/solutions.validation';
import { Field, PAGES, Section } from './pages-home.defaults';
type Obj = Record<string, unknown>;
const object = (v: unknown): v is Obj =>
  !!v && typeof v === 'object' && !Array.isArray(v);
export function inspectMissing(
  value: unknown,
  path = '',
  schema?: Field,
): string[] {
  if (schema?.kind === 'text') {
    const en = object(value) && typeof value.en === 'string' ? value.en.trim() : '';
    const ar = object(value) && typeof value.ar === 'string' ? value.ar.trim() : '';
    return (schema.required || en.length > 0) && !ar ? [`${path}.ar`] : [];
  }
  if (schema?.kind === 'object') {
    const fields = schema.fields ?? {};
    return Object.entries(fields).flatMap(([key, field]) =>
      inspectMissing(
        object(value) ? value[key] : undefined,
        path ? `${path}.${key}` : key,
        field,
      ),
    );
  }
  if (schema?.kind === 'array') {
    const items = Array.isArray(value) ? value : [];
    const requiredCount = schema.count ?? schema.min ?? 0;
    return Array.from({ length: Math.max(items.length, requiredCount) }, (_, i) =>
      inspectMissing(items[i], `${path}.${i}`, schema.item),
    ).flat();
  }
  if (Array.isArray(value))
    return value.flatMap((v, i) => inspectMissing(v, `${path}.${i}`));
  if (!object(value)) return [];
  if (typeof value.en === 'string' && typeof value.ar === 'string')
    return value.en.trim() && !value.ar.trim() ? [`${path}.ar`] : [];
  return Object.entries(value).flatMap(([k, v]) =>
    inspectMissing(v, path ? `${path}.${k}` : k),
  );
}

export function sectionFields(section: Section): Record<string, Field> {
  if (!section.shared) return section.fields;
  return (
    PAGES.find((page) => page.key === 'shared-blocks')?.sections.find(
      (shared) => shared.key === section.shared,
    )?.fields ?? {}
  );
}
export function validateContent(
  key: string,
  raw: unknown,
  current: Obj,
  uploaded: Set<string>,
  typeSlugs: Set<string>,
  categorySlugs: Set<string>,
): Obj {
  const page = PAGES.find((p) => p.key === key)!;
  const errors: Record<string, string[]> = {};
  const err = (path: string, msg: string) => {
    (errors[path] ??= []).push(msg);
  };
  const visit = (f: Field, v: unknown, old: unknown, path: string): unknown => {
    if (f.kind === 'text') {
      if (!object(v)) {
        err(path, 'Expected localized text.');
        return { en: '', ar: '' };
      }
      for (const k of Object.keys(v))
        if (k !== 'en' && k !== 'ar') err(`${path}.${k}`, 'Unknown field.');
      const en = typeof v.en === 'string' ? v.en.trim() : '';
      const ar = typeof v.ar === 'string' ? v.ar.trim() : '';
      if (typeof v.en !== 'string') err(`${path}.en`, 'Expected text.');
      if (typeof v.ar !== 'string') err(`${path}.ar`, 'Expected text.');
      if (f.required && !en)
        err(
          `${path}.en`,
          path.includes('.rotatingKeywords.') || path.includes('.stepLabels.')
            ? 'Fill in or remove empty rows.'
            : path.includes('.requirements.')
              ? 'Every row needs an English label.'
              : 'English text is required.',
        );
      if (en && !ar)
        err(
          `${path}.ar`,
          path.includes('.rotatingKeywords.') || path.includes('.stepLabels.')
            ? 'Arabic text is required for every item.'
            : 'Arabic text is required.',
        );
      if (f.max)
        for (const [lang, x] of Object.entries({ en, ar }))
          if (x.length > f.max)
            err(`${path}.${lang}`, `Maximum ${f.max} characters.`);
      return { en, ar };
    }
    if (f.kind === 'image') {
      if (v !== null && typeof v !== 'string')
        err(path, 'Expected an image URL or null.');
      if (v !== null && v !== old)
        err(path, 'Only the current image can be retained.');
      if (f.required && !v && !uploaded.has(path))
        err(path, 'Image is required.');
      return v;
    }
    if (f.kind === 'string') {
      if (typeof v !== 'string') err(path, 'Expected text.');
      return typeof v === 'string' ? v.trim() : '';
    }
    if (f.kind === 'boolean') {
      if (typeof v !== 'boolean') err(path, 'Expected boolean.');
      return v;
    }
    if (f.kind === 'link') {
      const s = typeof v === 'string' ? v.trim() : '';
      if (!s) err(path, 'Button link is required.');
      else if (!validSolutionLink(s))
        err(
          path,
          'Enter a path starting with / or a full URL starting with https://',
        );
      else if (s.startsWith('/')) {
        const url = new URL(s, 'https://local.invalid');
        const type = url.searchParams.get('type'),
          category = url.searchParams.get('category');
        if (type && !typeSlugs.has(type))
          err(path, 'Unknown enquiry type slug.');
        if (category && !categorySlugs.has(category))
          err(path, 'Unknown resource category slug.');
      }
      return s;
    }
    if (f.kind === 'object') {
      if (!object(v)) {
        err(path, 'Expected an object.');
        return {};
      }
      const fields = f.fields ?? {};
      for (const k of Object.keys(v))
        if (!(k in fields))
          err(`${path}.${k}`, 'Unknown or externally owned field.');
      return Object.fromEntries(
        Object.entries(fields).map(([k, field]) => [
          k,
          visit(field, v[k], object(old) ? old[k] : undefined, `${path}.${k}`),
        ]),
      );
    }
    if (!Array.isArray(v)) {
      err(path, 'Expected a list.');
      return [];
    }
    if (f.count !== undefined && v.length !== f.count)
      err(path, `Exactly ${f.count} items are required.`);
    if (f.min !== undefined && v.length < f.min)
      err(path, `Add at least ${f.min} items.`);
    if (f.maxItems !== undefined && v.length > f.maxItems)
      err(path, `Maximum ${f.maxItems} items.`);
    return v.map((x, i) =>
      visit(
        f.item!,
        x,
        Array.isArray(old) ? old[i] : undefined,
        `${path}.${i}`,
      ),
    );
  };
  if (!object(raw))
    throw new AppException('VALIDATION_ERROR', HttpStatus.BAD_REQUEST, {
      content: ['Expected an object.'],
    });
  const sections = page.sections.filter((s) => !s.shared);
  for (const k of Object.keys(raw))
    if (!sections.some((s) => s.key === k))
      err(`content.${k}`, 'Unknown or externally owned section.');
  const result = Object.fromEntries(
    sections.map((s) => [
      s.key,
      visit(
        { kind: 'object', fields: s.fields },
        raw[s.key],
        current[s.key],
        `content.${s.key}`,
      ),
    ]),
  );
  for (const path of uploaded) {
    const parts = path.split('.');
    const section = sections.find((s) => s.key === parts[1]);
    if (
      parts.length !== 3 ||
      parts[0] !== 'content' ||
      section?.fields[parts[2]]?.kind !== 'image'
    )
      err(path, 'Unknown image field.');
  }
  if (Object.keys(errors).length)
    throw new AppException('VALIDATION_ERROR', HttpStatus.BAD_REQUEST, errors);
  return result;
}
