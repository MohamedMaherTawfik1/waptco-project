import { ServiceUnavailableException } from '@nestjs/common';
import { Field, PAGES } from './pages-home.defaults';
import { sectionFields } from './pages-home.validation';
import { SOLUTION_KEYS } from '../solutions/solutions.defaults';
import { INDUSTRY_KEYS } from '../industries/industries.defaults';

type Obj = Record<string, unknown>;
const obj = (value: unknown): Obj =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Obj)
    : {};
const str = (value: unknown) => (typeof value === 'string' ? value : '');
const text = (value: unknown) => ({
  en: str(obj(value).en),
  ar: str(obj(value).ar),
});
const media = (value: unknown) =>
  typeof value === 'string' &&
  /^\/uploads\/settings\/[a-z0-9-]+\.(?:jpg|jpeg|png|webp|svg)$/i.test(value)
    ? value
    : null;

function project(value: unknown, field: Field): unknown {
  if (field.kind === 'text') return text(value);
  if (field.kind === 'image') return media(value);
  if (field.kind === 'string' || field.kind === 'link') return str(value);
  if (field.kind === 'boolean') return value === true;
  if (field.kind === 'object')
    return Object.fromEntries(
      Object.entries(field.fields ?? {}).map(([key, spec]) => [
        key,
        project(obj(value)[key], spec),
      ]),
    );
  if (field.kind === 'array') {
    const items = Array.isArray(value) ? value : [];
    if (field.count !== undefined && items.length !== field.count)
      throw new ServiceUnavailableException(
        'Home content requires initialization',
      );
    return items.map((item) => project(item, field.item!));
  }
}

function ordered<T extends string>(
  keys: readonly T[],
  rows: unknown,
  map: (row: Obj, key: T, index: number) => Obj,
) {
  const items = Array.isArray(rows) ? rows : [];
  return keys.map((key, index) => {
    const row = items.find((item: unknown) => obj(item).key === key);
    if (!row)
      throw new ServiceUnavailableException(
        'Home source content requires initialization',
      );
    return map(obj(row), key, index);
  });
}

export function publicHome(
  home: unknown,
  shared: unknown,
  solutions: unknown,
  industries: unknown,
  contactInfo: unknown,
) {
  const definition = PAGES.find((p) => p.key === 'home')!;
  const solutionCards = ordered(
    SOLUTION_KEYS,
    solutions,
    (row, key, index) => ({
      key,
      number: String(index + 1).padStart(2, '0'),
      cardTag: text(row.cardTag),
      name: text(row.name),
      shortDescription: text(row.shortDescription),
      image: media(row.image),
      homeCardLinks: (Array.isArray(row.homeCardLinks) ? row.homeCardLinks : [])
        .slice(0, 2)
        .map((item: unknown) => ({
          label: text(obj(item).label),
          link: str(obj(item).link),
        }))
        .filter(
          (item) =>
            item.link.trim() && (item.label.en.trim() || item.label.ar.trim()),
        ),
    }),
  );
  const industryTabs = ordered(INDUSTRY_KEYS, industries, (row, key) => ({
    key,
    name: text(row.name),
    shortDescription: text(row.shortDescription),
    linkLabel: text(row.linkLabel),
    buttonLink: str(row.buttonLink),
  }));
  return {
    key: definition.key,
    name: definition.name,
    path: definition.path,
    sections: definition.sections.map((section) => {
      const raw = section.shared
        ? obj(shared)[section.shared]
        : obj(home)[section.key];
      const content = project(raw, {
        kind: 'object',
        fields: sectionFields(section),
      }) as Obj;
      if (section.key === 'documentation')
        content.cards = (content.cards as Obj[]).map((card) => ({
          ...card,
          tags: str(card.tags)
            .split(',')
            .map((tag) => tag.trim())
            .filter(Boolean),
        }));
      if (section.key === 'howWeDeliver')
        content.pillars = (content.pillars as Obj[]).map((pillar, i) => ({
          ...pillar,
          number: String(i + 1).padStart(2, '0'),
        }));
      let external: unknown = null;
      if (section.key === 'coreAreas') external = solutionCards;
      if (section.key === 'industries') external = industryTabs;
      if (section.shared === 'contactCta') {
        const info = obj(contactInfo);
        external = {
          block: 'contactCta',
          content,
          contactInfo: {
            headOffice: text(info.headOffice),
            businessHours: text(info.businessHours),
            phone: str(info.phone),
            publicEmail: str(info.publicEmail),
            mapLink: str(info.mapLink),
          },
        };
      }
      return { key: section.key, name: section.name, content, external };
    }),
  };
}
