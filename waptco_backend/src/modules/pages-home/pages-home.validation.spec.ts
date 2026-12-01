/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-call */
import { defaultContent, PAGES } from './pages-home.defaults';
import { inspectMissing, validateContent } from './pages-home.validation';

type Obj = Record<string, any>;
function filled(value: any): any {
  if (Array.isArray(value)) return value.map(filled);
  if (value && typeof value === 'object') {
    if ('en' in value && 'ar' in value)
      return { en: value.en || 'English', ar: value.ar || 'عربي' };
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, filled(v)]),
    );
  }
  return value;
}
function home(): Obj {
  const value = filled(defaultContent(PAGES[0])) as Obj;
  value.hero.backgroundImage = '/existing.png';
  return value;
}
const validate = (input: Obj, current: Obj = input) =>
  validateContent(
    'home',
    input,
    current,
    new Set(),
    new Set(['technical-support']),
    new Set(['safety-documentation']),
  );
function errors(fn: () => unknown): Record<string, string[]> {
  try {
    fn();
    throw new Error('Expected validation error');
  } catch (e: any) {
    if (!e.fields) throw e;
    return e.fields;
  }
}
it('defines all fixed pages and section counts in order', () => {
  expect(PAGES.map((p) => p.key)).toEqual([
    'home',
    'about',
    'solutions',
    'industries',
    'partners',
    'resources',
    'contact',
    'shared-blocks',
  ]);
  expect(PAGES.map((p) => p.sections.length)).toEqual([9, 6, 5, 6, 6, 4, 3, 2]);
});
it('reports missing Arabic with field paths', () => {
  const v = home();
  v.howWeDeliver.heading.ar = '';
  expect(inspectMissing(v)).toContain('howWeDeliver.heading.ar');
  expect(
    errors(() => validate(v))['content.howWeDeliver.heading.ar'],
  ).toContain('Arabic text is required.');
});
it('counts required blank Arabic, ignores blank optional pairs, and trims translations recursively', () => {
  const value = {
    required: { en: '', ar: '' },
    optional: { en: '', ar: '' },
    whitespace: { en: 'English', ar: '  ' },
    rows: [{ label: { en: '', ar: '' } }, { label: { en: 'Row', ar: 'صف' } }],
  };
  const schema = {
    kind: 'object' as const,
    fields: {
      required: { kind: 'text' as const, required: true },
      optional: { kind: 'text' as const },
      whitespace: { kind: 'text' as const },
      rows: {
        kind: 'array' as const,
        count: 2,
        item: {
          kind: 'object' as const,
          fields: { label: { kind: 'text' as const, required: true } },
        },
      },
    },
  };

  expect(inspectMissing(value, 'content.test', schema)).toEqual([
    'content.test.required.ar',
    'content.test.whitespace.ar',
    'content.test.rows.0.label.ar',
  ]);
});
it('checks hero limits, keyword count, fixed arrays and rejects external section edits', () => {
  const v = home();
  v.hero.heading.en = 'x'.repeat(91);
  v.introBanner.rotatingKeywords = [{ en: 'one', ar: 'واحد' }];
  v.documentation.cards.pop();
  v.contact = { heading: { en: 'x', ar: 'س' } };
  const e = errors(() => validate(v));
  expect(e['content.hero.heading.en']).toContain('Maximum 90 characters.');
  expect(e['content.introBanner.rotatingKeywords']).toContain(
    'Add at least 2 items.',
  );
  expect(e['content.documentation.cards']).toBeDefined();
  expect(e['content.contact']).toBeDefined();
});
it('validates URLs, category and enquiry slugs', () => {
  const v = home();
  v.hero.button1.link = '//host/path';
  v.hero.button2.link = '/contact/?type=unknown';
  v.documentation.button.link = '/resources/?category=unknown';
  const e = errors(() => validate(v));
  expect(e['content.hero.button1.link']).toBeDefined();
  expect(e['content.hero.button2.link']).toBeDefined();
  expect(e['content.documentation.button.link']).toBeDefined();
});
it('does not allow clients to invent image URLs', () => {
  const v = home();
  const old = home();
  v.hero.backgroundImage = '/uploads/other.png';
  expect(
    errors(() => validate(v, old))['content.hero.backgroundImage'],
  ).toBeDefined();
});
