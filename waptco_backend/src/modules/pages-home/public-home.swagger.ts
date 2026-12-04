import { SchemaObject } from '@nestjs/swagger/dist/interfaces/open-api-spec.interface';
import { Field, PAGES } from './pages-home.defaults';
import { sectionFields } from './pages-home.validation';

const localized: SchemaObject = {
  type: 'object',
  required: ['en', 'ar'],
  properties: { en: { type: 'string' }, ar: { type: 'string' } },
};
const fields = (value: Record<string, Field>): Record<string, SchemaObject> =>
  Object.fromEntries(
    Object.entries(value).map(([key, field]) => [key, schema(field)]),
  );
function schema(field: Field): SchemaObject {
  if (field.kind === 'text') return localized;
  if (field.kind === 'image')
    return {
      type: 'string',
      nullable: true,
      example: '/uploads/settings/image.jpg',
    };
  if (field.kind === 'object')
    return { type: 'object', properties: fields(field.fields ?? {}) };
  if (field.kind === 'array')
    return {
      type: 'array',
      items: schema(field.item!),
      ...(field.count === undefined
        ? {}
        : { minItems: field.count, maxItems: field.count }),
    };
  return { type: field.kind === 'boolean' ? 'boolean' : 'string' };
}
const link: SchemaObject = {
  type: 'object',
  properties: { label: localized, link: { type: 'string' } },
};
const solution: SchemaObject = {
  type: 'object',
  properties: {
    key: { type: 'string', enum: ['technologies', 'chemicals', 'support'] },
    number: { type: 'string', example: '01' },
    cardTag: localized,
    name: localized,
    shortDescription: localized,
    image: { type: 'string', nullable: true },
    homeCardLinks: { type: 'array', maxItems: 2, items: link },
  },
};
const industry: SchemaObject = {
  type: 'object',
  properties: {
    key: { type: 'string', enum: ['industrial', 'potable', 'process'] },
    name: localized,
    shortDescription: localized,
    linkLabel: localized,
    buttonLink: { type: 'string' },
  },
};
const home = PAGES.find((p) => p.key === 'home')!;
const contactPage = PAGES.find((p) => p.key === 'contact')!;
export const contactResponseSchema: SchemaObject = { type: 'object', properties: { data: { type: 'object', properties: {
  key: { type: 'string', enum: ['contact'] }, name: { type: 'string' }, path: { type: 'string' },
  sections: { type: 'array', minItems: 3, maxItems: 3, items: { oneOf: contactPage.sections.map((section) => {
    const content = schema({ kind: 'object', fields: sectionFields(section) });
    if (section.key === 'enquiryForm') { const f = content.properties?.fields; if (f && 'items' in f && f.items && 'properties' in f.items && f.items.properties) f.items.properties.key = { type: 'string', enum: ['fullName','organisation','businessEmail','telephone','countryCity','message','technicalDetails'] }; }
    let external: SchemaObject = { nullable: true };
    if (section.key === 'enquiryForm') external = { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, slug: { type: 'string' }, name: localized, description: localized } } };
    if (section.key === 'sideNotes') external = { type: 'object', properties: { headOffice: localized, businessHours: localized, phone: { type: 'string' }, publicEmail: { type: 'string' }, mapLink: { type: 'string' } } };
    return { type: 'object', properties: { key: { type: 'string', enum: [section.key] }, name: { type: 'string' }, content, external, ...(section.key === 'enquiryForm' ? { defaultTypeSlug: { type: 'string', nullable: true } } : {}) } };
  }) } },
} } } };
const resourcesPage = PAGES.find((p) => p.key === 'resources')!;
const resourceFile: SchemaObject = { type: 'object', nullable: true, properties: { preview: { type: 'string' }, download: { type: 'string' } } };
const resourcePublic: SchemaObject = { type: 'object', properties: {
  id: { type: 'string' }, title: localized, description: localized, category: { type: 'object', properties: { id: { type: 'string' }, name: localized, slug: { type: 'string' } } },
  format: { type: 'string', enum: ['PDF', 'Listing'] }, pages: { type: 'integer', nullable: true }, featured: { type: 'boolean' }, order: { type: 'integer' }, fileState: { type: 'string', enum: ['Available', 'File not yet supplied', 'No file needed'] },
  files: { type: 'object', properties: { EN: resourceFile, AR: resourceFile } },
} };
export const resourcesResponseSchema: SchemaObject = { type: 'object', properties: { data: { type: 'object', properties: {
  key: { type: 'string', enum: ['resources'] }, name: { type: 'string' }, path: { type: 'string' },
  sections: { type: 'array', minItems: 4, maxItems: 4, items: { oneOf: resourcesPage.sections.map((section) => {
    const content = schema({ kind: 'object', fields: sectionFields(section) });
    let external: SchemaObject = { nullable: true };
    if (section.key === 'hero' || section.key === 'library') external = { type: 'array', ...(section.key === 'hero' ? { maxItems: 3 } : {}), items: resourcePublic };
    if (section.key === 'categories') external = { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, name: localized, slug: { type: 'string' }, order: { type: 'integer' }, published: { type: 'integer' }, filterLink: { type: 'string', nullable: true } } } };
    if (section.shared) external = { type: 'object', properties: { block: { type: 'string', example: 'discussApplication' }, content } };
    return { type: 'object', properties: { key: { type: 'string', enum: [section.key] }, name: { type: 'string' }, content, external, ...(section.key === 'library' ? { total: { type: 'integer' } } : {}) } };
  }) } },
} } } };
const partnersPage = PAGES.find((p) => p.key === 'partners')!;
export const partnersResponseSchema: SchemaObject = { type: 'object', properties: { data: { type: 'object', properties: {
  key: { type: 'string', enum: ['partners'] }, name: { type: 'string' }, path: { type: 'string' },
  sections: { type: 'array', minItems: 6, maxItems: 6, items: { oneOf: partnersPage.sections.map((section) => {
    const content = schema({ kind: 'object', fields: sectionFields(section) });
    if (section.key === 'relationships' && content.properties) content.properties.imageCaption = localized;
    if (section.key === 'approvedProfile') { const items = content.properties?.items; if (items && 'items' in items && items.items && 'properties' in items.items && items.items.properties) items.items.properties.number = { type: 'string' }; }
    let external: SchemaObject = { nullable: true };
    if (section.key === 'hero') external = { type: 'object', properties: { en: { type: 'array', maxItems: 3, items: { type: 'string' } }, ar: { type: 'array', maxItems: 3, items: { type: 'string' } }, partners: { type: 'array', maxItems: 3, items: { type: 'object', properties: { id: { type: 'string' }, sector: localized, name: localized } } } } };
    if (section.key === 'directory') external = { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, number: { type: 'string' }, logo: { type: 'string', nullable: true }, name: localized, description: localized, sector: localized, relationshipType: { type: 'string' }, relationship: localized, group: localized, basedIn: localized, externalLink: { type: 'string', nullable: true }, linkLabel: localized, sourceNote: localized, order: { type: 'integer' } } } };
    if (section.key === 'categories') external = { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, name: localized, description: localized, order: { type: 'integer' } } } };
    if (section.shared) external = { type: 'object', properties: { block: { type: 'string', example: 'discussApplication' }, content } };
    return { type: 'object', properties: { key: { type: 'string', enum: [section.key] }, name: { type: 'string' }, content, external } };
  }) } },
} } } };
const industriesPage = PAGES.find((p) => p.key === 'industries')!;
const industryPublic: SchemaObject = { type: 'object', properties: {
  key: { type: 'string', enum: ['industrial', 'potable', 'process'] }, number: { type: 'string' }, anchor: { type: 'string' },
  name: localized, sectionHeading: localized, shortName: localized, shortDescription: localized, fullDescription: localized,
  image: { type: 'string', nullable: true }, bullets: { type: 'array', items: localized }, tagIcon: { type: 'string', enum: ['No icon','Target','Loop','Check','Clock','Shield','Drop','Gauge','Leaf'] }, tag: localized, tagSubtitle: localized,
  highlights: { type: 'array', maxItems: 2, items: { type: 'object', properties: { icon: { type: 'string' }, value: localized, label: localized } } }, linkLabel: localized, buttonLink: { type: 'string' },
} };
export const industriesResponseSchema: SchemaObject = { type: 'object', properties: { data: { type: 'object', properties: {
  key: { type: 'string', enum: ['industries'] }, name: { type: 'string' }, path: { type: 'string' },
  sections: { type: 'array', minItems: 6, maxItems: 6, items: { oneOf: industriesPage.sections.map((section) => {
    const content = schema({ kind: 'object', fields: sectionFields(section) });
    if (section.key === 'discovery' || section.key === 'capabilities') {
      const cards = content.properties?.cards;
      if (cards && 'items' in cards && cards.items && 'properties' in cards.items && cards.items.properties) cards.items.properties.number = { type: 'string', example: '01' };
    }
    let external: SchemaObject = { nullable: true };
    if (section.key === 'hero') external = { type: 'array', minItems: 3, maxItems: 3, items: { type: 'object', properties: { key: { type: 'string' }, number: { type: 'string' }, anchor: { type: 'string' }, name: localized, image: { type: 'string', nullable: true } } } };
    if (section.key === 'industrySections') external = { type: 'array', minItems: 3, maxItems: 3, items: industryPublic };
    if (section.shared) external = { type: 'object', properties: { block: { type: 'string', example: 'discussApplication' }, content } };
    return { type: 'object', properties: { key: { type: 'string', enum: [section.key] }, name: { type: 'string' }, content, external } };
  }) } },
} } } };
export const solutionsResponseSchema: SchemaObject = {
  type: 'object', properties: { data: { type: 'object', properties: {
    key: { type: 'string', enum: ['solutions'] }, name: { type: 'string' }, path: { type: 'string' },
    sections: { type: 'array', minItems: 8, maxItems: 8, items: { type: 'object', properties: { key: { type: 'string', enum: ['hero', 'processFramework', 'solutionSections', 'technologies', 'chemicals', 'support', 'catalogueInformation', 'contact'] }, name: { type: 'string' }, content: { type: 'object', additionalProperties: true }, external: { nullable: true, description: 'Anchor links, framework columns, allowlisted legacy solution records, or catalogue rows and public update date. Administrative metadata is excluded.' } } } },
  } } },
};
const about = PAGES.find((p) => p.key === 'about')!;
export const aboutResponseSchema: SchemaObject = {
  type: 'object', properties: { data: { type: 'object', properties: {
    key: { type: 'string', enum: ['about'] }, name: { type: 'string', example: 'About' }, path: { type: 'string', example: '/en/about/' },
    sections: { type: 'array', minItems: 6, maxItems: 6, items: { oneOf: about.sections.map((section) => {
      const content = schema({ kind: 'object', fields: sectionFields(section) });
      return { type: 'object', properties: { key: { type: 'string', enum: [section.key] }, name: { type: 'string' }, content, external: section.shared ? { type: 'object', properties: { block: { type: 'string', example: 'contactCta' }, content, contactInfo: { type: 'object', properties: { headOffice: localized, businessHours: localized, phone: { type: 'string' }, publicEmail: { type: 'string' }, mapLink: { type: 'string' } } } } } : { nullable: true } } };
    }) } },
  } } },
};
export const homeResponseSchema: SchemaObject = {
  type: 'object',
  properties: {
    data: {
      type: 'object',
      properties: {
        key: { type: 'string', example: 'home' },
        name: { type: 'string', example: 'Home' },
        path: { type: 'string', example: '/en/' },
        sections: {
          type: 'array',
          minItems: 9,
          maxItems: 9,
          items: {
            oneOf: home.sections.map((section) => {
              const content = schema({
                kind: 'object',
                fields: sectionFields(section),
              });
              if (section.key === 'documentation') {
                const cards = content.properties?.cards;
                if (
                  cards &&
                  'items' in cards &&
                  cards.items &&
                  'properties' in cards.items &&
                  cards.items.properties
                )
                  cards.items.properties.tags = {
                    type: 'array',
                    items: { type: 'string' },
                  };
              }
              if (section.key === 'howWeDeliver') {
                const pillars = content.properties?.pillars;
                if (
                  pillars &&
                  'items' in pillars &&
                  pillars.items &&
                  'properties' in pillars.items &&
                  pillars.items.properties
                )
                  pillars.items.properties.number = {
                    type: 'string',
                    example: '01',
                  };
              }
              let external: SchemaObject = {
                nullable: true,
                description: 'Always null for this section.',
              };
              if (section.key === 'coreAreas')
                external = {
                  type: 'array',
                  minItems: 3,
                  maxItems: 3,
                  items: solution,
                };
              if (section.key === 'industries')
                external = {
                  type: 'array',
                  minItems: 3,
                  maxItems: 3,
                  items: industry,
                };
              if (section.shared === 'contactCta')
                external = {
                  type: 'object',
                  properties: {
                    block: { type: 'string', example: 'contactCta' },
                    content,
                    contactInfo: {
                      type: 'object',
                      properties: {
                        headOffice: localized,
                        businessHours: localized,
                        phone: { type: 'string' },
                        publicEmail: { type: 'string' },
                        mapLink: { type: 'string' },
                      },
                    },
                  },
                };
              return {
                type: 'object',
                properties: {
                  key: { type: 'string', enum: [section.key] },
                  name: { type: 'string' },
                  content,
                  external,
                },
              };
            }),
          },
        },
      },
    },
  },
};
