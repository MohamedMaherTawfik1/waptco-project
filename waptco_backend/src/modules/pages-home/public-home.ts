import { ServiceUnavailableException } from '@nestjs/common';
import { Field, PAGES } from './pages-home.defaults';
import { sectionFields } from './pages-home.validation';
import { SOLUTION_KEYS } from '../solutions/solutions.defaults';
import { INDUSTRY_KEYS } from '../industries/industries.defaults';
import { INDUSTRY_ICONS } from '../industries/dto/industry-input.dto';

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
        'Page content requires initialization',
      );
    return items.map((item) => project(item, field.item!));
  }
}

function sharedContact(content: Obj, contactInfo: unknown) {
  const info = obj(contactInfo);
  return {
    block: 'contactCta', content,
    contactInfo: { headOffice: text(info.headOffice), businessHours: text(info.businessHours), phone: str(info.phone), publicEmail: str(info.publicEmail), mapLink: str(info.mapLink) },
  };
}

export function publicContact(page: unknown, settings: unknown) {
  const definition = PAGES.find((p) => p.key === 'contact')!;
  const data = obj(page), config = obj(settings);
  const fallback = (value: unknown) => { const v = text(value); return { en: v.en, ar: v.ar.trim() ? v.ar : v.en }; };
  const localize = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(localize);
    const v = obj(value);
    if (typeof v.en === 'string' && typeof v.ar === 'string') return fallback(v);
    if (value && typeof value === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, localize(x)]));
    return value;
  };
  const types = (Array.isArray(config.enquiryTypes) ? config.enquiryTypes : []).map((entry: unknown) => ({ id: str(obj(entry).id), name: fallback(obj(entry).name), slug: str(obj(entry).slug), description: fallback(obj(entry).description) }));
  const defaultType = types.find((entry) => entry.slug === 'general-enquiry')?.slug ?? types[0]?.slug ?? null;
  const info = obj(config.contactInfo);
  const contactInfo = { headOffice: fallback(info.headOffice), businessHours: fallback(info.businessHours), phone: str(info.phone), publicEmail: str(info.publicEmail), mapLink: str(info.mapLink) };
  const identifiers = ['fullName', 'organisation', 'businessEmail', 'telephone', 'countryCity', 'message', 'technicalDetails'];
  return { key: definition.key, name: definition.name, path: definition.path, sections: definition.sections.map((section) => {
    const content = localize(project(data[section.key], { kind: 'object', fields: sectionFields(section) })) as Obj;
    if (section.key === 'enquiryForm') content.fields = (content.fields as Obj[]).map((field, i) => ({ ...field, key: identifiers[i] }));
    const external = section.key === 'enquiryForm' ? types : section.key === 'sideNotes' ? contactInfo : null;
    return { key: section.key, name: section.name, content, external, ...(section.key === 'enquiryForm' ? { defaultTypeSlug: defaultType } : {}) };
  }) };
}

export function publicDiscussApplication(shared: unknown) {
  const section = PAGES.find((p) => p.key === 'shared-blocks')!.sections.find((s) => s.key === 'discussApplication')!;
  const content = project(obj(shared).discussApplication, { kind: 'object', fields: section.fields }) as Obj;
  return { block: 'discussApplication', content };
}

export function publicIndustries(page: unknown, shared: unknown, industryRows: unknown) {
  const definition = PAGES.find((p) => p.key === 'industries')!;
  const icons: readonly string[] = INDUSTRY_ICONS;
  const icon = (value: unknown) => typeof value === 'string' && icons.includes(value) ? value : 'No icon';
  const industries = ordered(INDUSTRY_KEYS, industryRows, (row, key, index) => ({
    key, number: String(index + 1).padStart(2, '0'), anchor: `#${key}`,
    name: text(row.name), sectionHeading: text(row.sectionHeading), shortName: text(row.shortName),
    shortDescription: text(row.shortDescription), fullDescription: text(row.fullDescription), image: media(row.image),
    bullets: (Array.isArray(row.bullets) ? row.bullets : []).map(text), tagIcon: icon(row.tagIcon),
    tag: text(row.tag), tagSubtitle: text(row.tagSubtitle),
    highlights: (Array.isArray(row.highlights) ? row.highlights : []).slice(0, 2).map((entry: unknown) => ({ icon: icon(obj(entry).icon), value: text(obj(entry).value), label: text(obj(entry).label) })),
    linkLabel: text(row.linkLabel), buttonLink: str(row.buttonLink),
  }));
  const heroCards = industries.map(({ key, number, anchor, name, image }) => ({ key, number, anchor, name, image }));
  return { key: definition.key, name: definition.name, path: definition.path,
    sections: definition.sections.map((section) => {
      const sharedBlock = section.shared === 'discussApplication' ? publicDiscussApplication(shared) : null;
      const raw = obj(page)[section.key];
      const content = sharedBlock ? sharedBlock.content : project(raw, { kind: 'object', fields: sectionFields(section) }) as Obj;
      if (section.key === 'discovery' || section.key === 'capabilities') content.cards = (content.cards as Obj[]).map((card, index) => ({ ...card, number: String(index + 1).padStart(2, '0') }));
      const external = section.key === 'hero' ? heroCards : section.key === 'industrySections' ? industries : sharedBlock;
      return { key: section.key, name: section.name, content, external };
    }),
  };
}

export function publicPartners(page: unknown, shared: unknown, rawPartners: unknown, rawCategories: unknown) {
  const definition = PAGES.find((p) => p.key === 'partners')!;
  const labels: Record<string, { en: string; ar: string }> = {
    'Group company': { en: 'Tamimi Energy company', ar: 'إحدى شركات تميمي للطاقة' },
    'Authorised partner': { en: 'Authorised partner', ar: 'شريك معتمد' },
    'Technology partner': { en: 'Authorised technology partner', ar: 'شريك تقني معتمد' },
  };
  const https = (value: unknown) => {
    if (typeof value !== 'string' || value !== value.trim() || !value.startsWith('https://')) return null;
    try { const url = new URL(value); return url.protocol === 'https:' && url.hostname && !url.username && !url.password ? value : null; } catch { return null; }
  };
  const partners = (Array.isArray(rawPartners) ? rawPartners : []).map((value: unknown, index: number) => {
    const row = obj(value), relationshipType = str(row.relationshipType);
    return { id: str(row.id), number: String(index + 1).padStart(2, '0'), logo: media(row.logo), name: text(row.name), description: text(row.description), sector: text(row.sector), relationshipType, relationship: labels[relationshipType] ?? { en: '', ar: '' }, group: text(row.group), basedIn: text(row.basedIn), externalLink: https(row.externalLink), linkLabel: text(row.linkLabel), sourceNote: text(row.sourceNote), order: typeof row.order === 'number' ? row.order : 0 };
  });
  const hero = (Array.isArray(rawPartners) ? rawPartners : []).map(obj).filter((p) => p.showInHero === true).slice(0, 3).map((p) => ({ id: str(p.id), sector: text(p.sector), name: text(p.name) }));
  const categories = (Array.isArray(rawCategories) ? rawCategories : []).map((value: unknown) => { const row = obj(value); return { id: str(row.id), name: text(row.name), description: text(row.description), order: typeof row.order === 'number' ? row.order : 0 }; });
  const heroCaption = text(obj(obj(page).hero).imageCaption);
  return { key: definition.key, name: definition.name, path: definition.path, sections: definition.sections.map((section) => {
    const sharedBlock = section.shared === 'discussApplication' ? publicDiscussApplication(shared) : null;
    const content = sharedBlock ? sharedBlock.content : project(obj(page)[section.key], { kind: 'object', fields: sectionFields(section) }) as Obj;
    if (section.key === 'relationships') content.imageCaption = heroCaption;
    if (section.key === 'approvedProfile') content.items = (content.items as Obj[]).map((item, index) => ({ ...item, number: String(index + 1).padStart(2, '0') }));
    const external = section.key === 'hero' ? { en: hero.map((p) => `${p.sector.en} (${p.name.en})`), ar: hero.map((p) => `${p.sector.ar} (${p.name.ar})`), partners: hero } : section.key === 'directory' ? partners : section.key === 'categories' ? categories : sharedBlock;
    return { key: section.key, name: section.name, content, external };
  }) };
}

export function publicResources(page: unknown, shared: unknown, library: unknown) {
  const definition = PAGES.find((p) => p.key === 'resources')!;
  const source = obj(library);
  const list = (value: unknown) => (Array.isArray(value) ? value : []).map((entry: unknown) => {
    const row = obj(entry), category = obj(row.category), id = str(row.id);
    const format = row.format === 'PDF' ? 'PDF' : 'Listing';
    const available = format === 'PDF' && row.fileState === 'Available' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
    const fileState = format === 'Listing' ? 'No file needed' : available ? 'Available' : 'File not yet supplied';
    const links = (language: string) => available ? { preview: `/api/v1/public/resources/${id}/files/${language}/preview`, download: `/api/v1/public/resources/${id}/files/${language}/download` } : null;
    return { id, title: text(row.title), description: text(row.description), category: { id: str(category.id), name: text(category.name), slug: str(category.slug) }, format, pages: format === 'PDF' && typeof row.pages === 'number' ? row.pages : null, featured: row.featured === true, order: typeof row.order === 'number' ? row.order : 0, fileState, files: { EN: links('EN'), AR: links('AR') } };
  });
  const items = list(source.resources), hero = list(source.hero).slice(0, 3);
  const categories = (Array.isArray(source.categories) ? source.categories : []).map((entry: unknown) => {
    const row = obj(entry), slug = str(row.slug);
    return { id: str(row.id), name: text(row.name), slug, order: typeof row.order === 'number' ? row.order : 0, published: typeof row.published === 'number' ? row.published : 0, filterLink: /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ? `/resources/?category=${slug}#library` : null };
  });
  return { key: definition.key, name: definition.name, path: definition.path, sections: definition.sections.map((section) => {
    const sharedBlock = section.shared === 'discussApplication' ? publicDiscussApplication(shared) : null;
    const content = sharedBlock ? sharedBlock.content : project(obj(page)[section.key], { kind: 'object', fields: sectionFields(section) });
    const external = section.key === 'hero' ? hero : section.key === 'categories' ? categories : section.key === 'library' ? items : sharedBlock;
    return { key: section.key, name: section.name, content, external, ...(section.key === 'library' ? { total: items.length } : {}) };
  }) };
}

export function publicAbout(about: unknown, shared: unknown, contactInfo: unknown) {
  const definition = PAGES.find((p) => p.key === 'about')!;
  return {
    key: definition.key, name: definition.name, path: definition.path,
    sections: definition.sections.map((section) => {
      const raw = section.shared ? obj(shared)[section.shared] : obj(about)[section.key];
      const content = project(raw, { kind: 'object', fields: sectionFields(section) }) as Obj;
      return { key: section.key, name: section.name, content, external: section.shared === 'contactCta' ? sharedContact(content, contactInfo) : null };
    }),
  };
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

export function publicSolutions(page: unknown, solutionRows: unknown, catalogue: unknown) {
  const definition = PAGES.find((p) => p.key === 'solutions')!;
  const data = obj(page);
  const cards = ordered(SOLUTION_KEYS, solutionRows, (row, key, index) => {
    const badge = obj(row.imageBadge);
    const record: Obj = {
      key, number: String(index + 1).padStart(2, '0'), anchor: `#${key}`,
      menuLabel: text(row.menuLabel), sectionHeading: text(row.sectionHeading), fullDescription: text(row.fullDescription),
      note: text(row.note), image: media(row.image), imageBadge: { title: text(badge.title), subtitle: text(badge.subtitle) },
      buttons: (Array.isArray(row.buttons) ? row.buttons : []).slice(0, 2).map((x: unknown) => ({ label: text(obj(x).label), link: str(obj(x).link) })).filter((x) => x.link.trim() && (x.label.en.trim() || x.label.ar.trim())),
    };
    if (key === 'technologies') record.technologies = (Array.isArray(row.technologies) ? row.technologies : []).map(text);
    if (key === 'chemicals') record.productCategories = (Array.isArray(row.productCategories) ? row.productCategories : []).map((x: unknown) => ({ name: text(obj(x).name), subTypes: (Array.isArray(obj(x).subTypes) ? obj(x).subTypes as unknown[] : []).map(text) }));
    if (key === 'support') record.supportSteps = (Array.isArray(row.supportSteps) ? row.supportSteps : []).map((x: unknown) => ({ title: text(obj(x).title), description: text(obj(x).description) }));
    return record;
  });
  const source = Array.isArray(solutionRows) ? solutionRows : [];
  const legacy = ordered(SOLUTION_KEYS, source, (row, key, index) => {
    const badge = obj(row.imageBadge);
    const links = (value: unknown) => (Array.isArray(value) ? value : []).map((item: unknown) => ({ label: text(obj(item).label), link: str(obj(item).link) }));
    const item: Obj = {
      key, anchor: key, number: index + 1, viewOnWebsite: `/en/solutions/#${key}`,
      name: text(row.name), sectionHeading: text(row.sectionHeading), shortName: text(row.shortName),
      menuLabel: text(row.menuLabel), cardTag: text(row.cardTag), shortDescription: text(row.shortDescription),
      fullDescription: text(row.fullDescription), note: text(row.note), image: media(row.image),
      imageBadge: { title: text(badge.title), subtitle: text(badge.subtitle) },
      buttons: links(row.buttons), homeCardLinks: links(row.homeCardLinks),
    };
    if (Array.isArray(row.technologies)) item.technologies = row.technologies.map(text);
    if (Array.isArray(row.productCategories)) item.productCategories = row.productCategories.map((entry: unknown) => ({ name: text(obj(entry).name), subTypes: (Array.isArray(obj(entry).subTypes) ? obj(entry).subTypes as unknown[] : []).map(text) }));
    if (Array.isArray(row.supportSteps)) item.supportSteps = row.supportSteps.map((entry: unknown, i: number) => ({ title: text(obj(entry).title), description: text(obj(entry).description), number: i + 1 }));
    return item;
  });
  const columns = ordered(SOLUTION_KEYS, source, (row, key, index) => ({ key, number: String(index + 1).padStart(2, '0'), shortName: text(row.shortName) }));
  const anchors = ordered(SOLUTION_KEYS, source, (row, key, index) => ({ key, number: String(index + 1).padStart(2, '0'), name: text(row.name), anchor: `#${key}` }));
  const cat = obj(catalogue), meta = obj(cat.meta);
  const rows = (Array.isArray(cat.data) ? cat.data : []).map((entry: unknown) => {
    const row = obj(entry), availability = obj(row.availability);
    return { id: str(row.id), category: text(row.category), families: (Array.isArray(row.families) ? row.families : []).map(text), availability: { code: str(availability.code), en: str(availability.en), ar: str(availability.ar) }, order: typeof row.order === 'number' ? row.order : 0 };
  }).sort((a, b) => a.order - b.order);
  const sections = definition.sections.flatMap<{ key: string; name: string; content: unknown; external: unknown }>((section) => {
    if (section.key === 'solutionSections') return [{ key: section.key, name: section.name, content: project(data.solutionSections, { kind: 'object', fields: sectionFields(section) }), external: legacy }];
    const content = project(data[section.key], { kind: 'object', fields: sectionFields(section) }) as Obj;
    let external: unknown = null;
    if (section.key === 'hero') external = anchors;
    if (section.key === 'processFramework') {
      const raw = obj(data.processFramework);
      content.requirements = (Array.isArray(raw.requirements) ? raw.requirements : []).map((entry: unknown) => {
        const row = obj(entry);
        return { label: text(row.label), ...Object.fromEntries(SOLUTION_KEYS.map((key) => [key, typeof row[key] === 'boolean' ? row[key] : null])) };
      });
      external = columns;
    }
    if (section.key === 'catalogueInformation') external = { data: rows, meta: { updatedAt: typeof meta.updatedAt === 'string' ? meta.updatedAt : null, updatedMonth: meta.updatedMonth ? text(meta.updatedMonth) : null } };
    return [{ key: section.key, name: section.name, content, external }];
  });
  sections.push(...cards.map((card) => ({ key: str(card.key), name: str(card.key), content: card, external: null })));
  return { key: definition.key, name: definition.name, path: definition.path, sections };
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
        external = sharedContact(content, contactInfo);
      }
      return { key: section.key, name: section.name, content, external };
    }),
  };
}
