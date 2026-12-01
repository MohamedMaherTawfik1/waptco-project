export type Field = {
  kind: 'text' | 'link' | 'image' | 'string' | 'boolean' | 'array' | 'object';
  required?: boolean;
  max?: number;
  value?: string;
  fields?: Record<string, Field>;
  count?: number;
  min?: number;
  maxItems?: number;
  item?: Field;
  groupLogo?: boolean;
};
export type Section = {
  key: string;
  name: string;
  fields: Record<string, Field>;
  source?: string;
  shared?: string;
};
const text = (required = false, max?: number, value?: string): Field => ({
  kind: 'text',
  required,
  max,
  value,
});
const image = (required = false, groupLogo = false): Field => ({
  kind: 'image',
  required,
  groupLogo,
});
const str = (): Field => ({ kind: 'string' });
const bool = (): Field => ({ kind: 'boolean' });
const obj = (fields: Record<string, Field>): Field => ({
  kind: 'object',
  fields,
});
const list = (count: number, fields: Record<string, Field>): Field => ({
  kind: 'array',
  count,
  item: obj(fields),
});
const link = (value: string, max?: number): Field =>
  obj({
    label: text(true, max),
    link: { kind: 'link', required: true, value },
  });
const section = (
  key: string,
  name: string,
  fields: Record<string, Field>,
  source?: string,
  shared?: string,
): Section => ({ key, name, fields, source, shared });
const pair = { title: text(), description: text() };
const sharedContact = () =>
  section('contact', 'Contact', {}, 'shared-blocks', 'contactCta');
const sharedDiscuss = () =>
  section(
    'callToAction',
    'Call to action',
    {},
    'shared-blocks',
    'discussApplication',
  );
export const PAGES: {
  key: string;
  name: string;
  path: string | null;
  sections: Section[];
}[] = [
  {
    key: 'home',
    name: 'Home',
    path: '/en/',
    sections: [
      section('hero', 'Hero', {
        kicker: text(),
        heading: text(true, 90),
        summary: text(true, 260),
        backgroundImage: image(true),
        button1: link('/#capabilities', 28),
        button2: link('/about/', 28),
      }),
      section('introBanner', 'Intro banner', {
        label: text(false, undefined, 'Corporate Commitment'),
        heading: text(true),
        supportingText: text(),
        rotatingKeywords: {
          kind: 'array',
          min: 2,
          maxItems: 8,
          item: text(true),
        },
        button1: link('/contact/'),
        button2: link('/about/'),
      }),
      section('aboutWaptco', 'About WAPTCO', {
        label: text(),
        statement: text(true),
        missionLine: text(),
        description: text(true),
        image: image(),
        steps: list(3, pair),
        button: link('/about/'),
      }),
      section(
        'coreAreas',
        'Our Core Areas',
        { label: text(), heading: text(true), intro: text() },
        'solutions',
      ),
      section('howWeDeliver', 'How We Deliver', {
        label: text(false, undefined, 'How We Deliver|كيف نُنجز'),
        heading: text(true),
        cardLabel: text(false, undefined, 'Corporate Commitment'),
        cardText: text(),
        stats: list(3, { value: text(), label: text() }),
        pillars: list(3, pair),
      }),
      section(
        'industries',
        'Industries & Applications',
        { label: text(), heading: text(true), intro: text() },
        'industries',
      ),
      section('documentation', 'Documentation', {
        label: text(),
        heading: text(true),
        intro: text(),
        button: link('/contact/'),
        cards: list(4, { title: text(), description: text(), tags: str() }),
      }),
      section('ecosystem', 'WAPTICO', {
        label: text(),
        heading: text(true),
        text: text(),
        blocks: list(2, { label: text(), title: text(), description: text() }),
        groupLogo: image(false, true),
      }),
      sharedContact(),
    ],
  },
  {
    key: 'about',
    name: 'About',
    path: '/en/about/',
    sections: [
      section('hero', 'Hero', {
        eyebrow: text(),
        heading: text(true, 90),
        keyFacts: list(3, { label: text(), value: text() }),
        image: image(true),
      }),
      section('overview', 'Company overview', {
        heading: text(true),
        paragraph: text(true),
        cards: list(3, pair),
      }),
      section('visionMission', 'Vision & Mission', {
        label: text(),
        vision: text(true),
        mission: text(true),
        badge: text(),
      }),
      section('whyWaptco', 'Why WAPTCO', {
        label: text(),
        heading: text(true),
        image: image(),
        items: list(3, pair),
      }),
      section('groupRelationship', 'Group relationship', {
        label: text(),
        heading: text(true),
        paragraph: text(),
        image: image(),
        tagline: text(),
        statText: text(),
      }),
      sharedContact(),
    ],
  },
  {
    key: 'solutions',
    name: 'Solutions',
    path: '/en/solutions/',
    sections: [
      section(
        'hero',
        'Hero',
        { image: image(true), heading: text(true), intro: text() },
        'solutions',
      ),
      section(
        'processFramework',
        'Process Framework',
        {
          label: text(),
          heading: text(true),
          paragraph: text(),
          requirements: {
            kind: 'array',
            item: obj({
              label: text(true),
              technologies: bool(),
              chemicals: bool(),
              support: bool(),
            }),
          },
          summaryLine: text(),
        },
        'solutions',
      ),
      section('solutionSections', 'Solution sections (01–03)', {}, 'solutions'),
      section(
        'catalogueInformation',
        'Catalogue Information',
        {
          label: text(),
          heading: text(true),
          note: text(),
          image: image(),
          button: link('/contact/'),
          footnote: text(),
        },
        'chemical-catalogue',
      ),
      section('contact', 'Contact', {
        heading: text(true),
        text: text(),
        image: image(),
        button1: link('/contact/'),
        button2: link('/about/'),
      }),
    ],
  },
  {
    key: 'industries',
    name: 'Industries & Applications',
    path: '/en/industries/',
    sections: [
      section(
        'hero',
        'Hero',
        {
          eyebrow: text(),
          heading: text(true),
          link: link('/industries/#applications'),
        },
        'industries',
      ),
      section('requirementsOverview', 'Requirements Overview', {
        heading: text(true),
        items: list(4, pair),
      }),
      section('industrySections', 'Industries (01–03)', {}, 'industries'),
      section('discovery', 'Discovery', {
        label: text(),
        heading: text(true),
        intro: text(),
        cards: list(4, { title: text(), question: text() }),
      }),
      section('capabilities', 'Explore Capabilities', {
        label: text(),
        heading: text(true),
        subtext: text(),
        cards: list(3, { title: text(), badge: text(), description: text() }),
      }),
      sharedDiscuss(),
    ],
  },
  {
    key: 'partners',
    name: 'Partners & Technologies',
    path: '/en/partners/',
    sections: [
      section(
        'hero',
        'Hero',
        {
          eyebrow: text(),
          heading: text(true),
          intro: text(),
          image: image(true),
          imageCaption: text(),
        },
        'partners-technologies',
      ),
      section('relationships', 'Technology relationships', {
        label: text(),
        heading: text(true),
        text: text(),
        link: link('/partners/#directory'),
      }),
      section(
        'directory',
        'Partner directory',
        { heading: text(true), intro: text() },
        'partners-technologies',
      ),
      section(
        'categories',
        'Technology categories',
        { heading: text(true), note: text() },
        'partners-technologies',
      ),
      section('approvedProfile', 'What an Approved Profile Will Show', {
        label: text(),
        heading: text(true),
        intro: text(),
        items: list(6, pair),
      }),
      sharedDiscuss(),
    ],
  },
  {
    key: 'resources',
    name: 'Resources',
    path: '/en/resources/',
    sections: [
      section(
        'hero',
        'Hero',
        {
          heading: text(true),
          intro: text(),
          button1: link('/resources/#library'),
          button2: link('/contact/'),
        },
        'resources',
      ),
      section(
        'categories',
        'Library categories',
        { heading: text(true), note: text() },
        'resources',
      ),
      section(
        'library',
        'Resource library',
        { heading: text(true), note: text(), searchPlaceholder: text() },
        'resources',
      ),
      sharedDiscuss(),
    ],
  },
  {
    key: 'contact',
    name: 'Contact',
    path: '/en/contact/',
    sections: [
      section('intro', 'Intro', {
        heading: text(true),
        intro: text(),
        stepLabels: { kind: 'array', count: 3, item: text(true) },
      }),
      section(
        'enquiryForm',
        'Enquiry form',
        {
          step1Question: text(true),
          fields: list(7, { label: text(), hint: text() }),
          sendButtonLabel: text(true),
          successMessage: text(true),
        },
        'settings',
      ),
      section('sideNotes', 'Side notes', {
        whatHappensNextTitle: text(),
        whatHappensNextText: text(),
        urgentSupportTitle: text(),
        urgentSupportText: text(),
      }),
    ],
  },
  {
    key: 'shared-blocks',
    name: 'Shared Blocks',
    path: null,
    sections: [
      section(
        'contactCta',
        'Contact CTA',
        {
          label: text(),
          heading: text(true),
          text: text(true),
          button1: link('/contact/'),
          button2: link('/contact/'),
          imagePanel: image(),
          imagePanelTitle: text(),
          imagePanelSubtitle: text(),
        },
        'settings',
      ),
      section('discussApplication', 'Discuss Your Application', {
        heading: text(true),
        text: text(true),
        button: link('/contact/'),
        backgroundImage: image(true),
      }),
    ],
  },
];
export function initialField(f: Field): unknown {
  switch (f.kind) {
    case 'text': {
      const [en, ar] = (f.value ?? '').split('|');
      return { en, ar: ar ?? '' };
    }
    case 'link':
      return f.value ?? '';
    case 'string':
      return '';
    case 'boolean':
      return false;
    case 'image':
      return null;
    case 'object':
      return Object.fromEntries(
        Object.entries(f.fields ?? {}).map(([k, v]) => [k, initialField(v)]),
      );
    case 'array':
      return Array.from({ length: f.count ?? f.min ?? 0 }, () =>
        initialField(f.item!),
      );
  }
}
export function defaultContent(
  page: (typeof PAGES)[number],
): Record<string, unknown> {
  return Object.fromEntries(
    page.sections
      .filter((s) => !s.shared)
      .map((s) => [
        s.key,
        Object.fromEntries(
          Object.entries(s.fields).map(([k, v]) => [k, initialField(v)]),
        ),
      ]),
  );
}
