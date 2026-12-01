/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-call, @typescript-eslint/require-await */
jest.mock('@nestjs/config', () => ({ ConfigService: class {} }));
jest.mock('@nestjs/typeorm', () => ({
  InjectRepository: () => () => undefined,
}));
import { PagesHomeService } from './pages-home.service';
import { PAGES, defaultContent } from './pages-home.defaults';
import { PagesHomeEntity } from './entities/pages-home.entity';

type Obj = Record<string, any>;
function filled(v: any): any {
  if (Array.isArray(v)) return v.map(filled);
  if (v && typeof v === 'object') {
    if ('en' in v && 'ar' in v)
      return { en: v.en || 'English', ar: v.ar || 'عربي' };
    return Object.fromEntries(
      Object.entries(v).map(([k, x]) => [k, filled(x)]),
    );
  }
  return v;
}
function setup() {
  const rows = new Map(
    PAGES.map((p) => [
      p.key,
      {
        key: p.key,
        content: defaultContent(p),
        updatedAt: null as unknown as Date,
        lastUpdatedAt: null,
        updatedById: null,
      },
    ]),
  );
  const repo: Obj = {
    findOne: jest.fn(async ({ where }: any) => rows.get(where.key)),
    createQueryBuilder: () => {
      let key = '';
      const q = {
        setLock: () => q,
        where: (_: string, p: any) => {
          key = p.key;
          return q;
        },
        getOne: async () => rows.get(key),
      };
      return q;
    },
    save: jest.fn(async (row: any) => {
      rows.set(row.key, row);
      return row;
    }),
  };
  const manager: Obj = {
    getRepository: () => repo,
    query: jest.fn(async () => ({ affectedRows: 1 })),
  };
  manager.transaction = async (fn: any) => fn(manager);
  repo.manager = manager;
  const settings = {
    publicSettings: jest.fn(async () => ({
      enquiryTypes: [{ slug: 'technical-support' }],
      contactInfo: {
        headOffice: { en: 'HQ', ar: 'مقر' },
        businessHours: { en: 'Hours', ar: 'ساعات' },
      },
    })),
  };
  const solutions = {
    publicPage: jest.fn(async () => ({
      solutions: [],
      catalogue: { data: [], meta: {} },
    })),
  };
  const industries = { list: jest.fn(async () => ({ data: [] })) };
  const resources = {
    publicLibrary: jest.fn(async () => ({
      categories: [],
      hero: [],
      resources: [],
    })),
  };
  const partners = {
    publicDirectory: jest.fn(async () => ({
      partners: [],
      hero: [],
      categories: [],
    })),
  };
  const media = { prepare: jest.fn(), write: jest.fn(), remove: jest.fn() };
  const activity = { record: jest.fn(async () => undefined) };
  return {
    rows,
    repo,
    manager,
    media,
    activity,
    service: new PagesHomeService(
      repo as any,
      activity as any,
      solutions as any,
      industries as any,
      resources as any,
      partners as any,
      settings as any,
      media as any,
    ),
  };
}
const actor = {
  id: '10000000-0000-4000-8000-000000000000',
  fullName: 'Admin',
} as any;
it('rejects stale versions before publishing', async () => {
  const x = setup();
  const row = x.rows.get('home')!;
  row.updatedAt = new Date('2026-01-01T00:00:00.000Z') as any;
  await expect(
    x.service.save(
      'home',
      { lastUpdatedAt: null, content: row.content },
      [],
      actor,
    ),
  ).rejects.toMatchObject({ code: 'CONFLICT' });
  expect(x.activity.record).not.toHaveBeenCalled();
});
it('uses required Arabic fields consistently in page list and section details', async () => {
  const x = setup();
  const row = x.rows.get('home')!;
  const content = JSON.parse(JSON.stringify(row.content)) as Obj;
  content.hero.heading = { en: '', ar: '   ' };
  content.hero.kicker = { en: '', ar: '' };
  row.content = content;

  const detail = await x.service.get('home');
  const hero = detail.sections.find((section) => section.key === 'hero')!;
  expect(hero.missingFields).toContain('content.hero.heading.ar');
  expect(hero.missingFields).not.toContain('content.hero.kicker.ar');

  const list = await x.service.list();
  const home = list.data.find((page) => page.key === 'home')!;
  expect(home.missingArabic).toBe(detail.missingArabic);
});
it('reflects the same saved shared block in both pages', async () => {
  const x = setup();
  const row = x.rows.get('shared-blocks')!;
  const content = filled(row.content) as Obj;
  content.discussApplication.backgroundImage = '/existing.png';
  (row.content as Obj).discussApplication.backgroundImage = '/existing.png';
  content.contactCta.heading = { en: 'Changed', ar: 'تغيير' };
  await x.service.save(
    'shared-blocks',
    { lastUpdatedAt: null, content },
    [],
    actor,
  );
  const home = await x.service.get('home');
  const about = await x.service.get('about');
  for (const page of [home, about])
    expect(
      (
        page.sections.find((s) => s.sharedBlock === 'contactCta')!
          .content as Obj
      ).heading.en,
    ).toBe('Changed');
  expect(x.activity.record).toHaveBeenCalledTimes(1);
});
it('keeps the existing image when replacement validation fails', async () => {
  const x = setup();
  const row = x.rows.get('home')!;
  (row.content as Obj).hero.backgroundImage = '/existing.png';
  x.media.prepare.mockRejectedValue(new Error('Image is larger than 5 MB.'));
  await expect(
    x.service.save(
      'home',
      { lastUpdatedAt: null, content: row.content },
      [{ fieldname: 'content.hero.backgroundImage' }] as any,
      actor,
    ),
  ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  expect((row.content as Obj).hero.backgroundImage).toBe('/existing.png');
  expect(x.repo.save).not.toHaveBeenCalled();
});
it('updates the stored entity actor with the content transaction', async () => {
  const x = setup();
  const row = x.rows.get('shared-blocks')!;
  const content = filled(row.content) as Obj;
  content.discussApplication.backgroundImage = '/existing.png';
  (row.content as Obj).discussApplication.backgroundImage = '/existing.png';
  await x.service.save(
    'shared-blocks',
    { lastUpdatedAt: null, content },
    [],
    actor,
  );
  expect((x.rows.get('shared-blocks') as PagesHomeEntity).updatedById).toBe(
    actor.id,
  );
  expect(x.activity.record).toHaveBeenCalled();
});

it('keeps the current image when writing a valid replacement fails', async () => {
  const x = setup();
  const row = x.rows.get('home')!;
  const content = filled(row.content) as Obj;
  content.hero.backgroundImage = '/existing.png';
  (row.content as Obj).hero.backgroundImage = '/existing.png';
  x.media.prepare.mockResolvedValue({
    data: Buffer.from('valid'),
    ext: '.png',
  });
  x.media.write.mockRejectedValue(new Error('storage unavailable'));
  await expect(
    x.service.save(
      'home',
      { lastUpdatedAt: null, content },
      [{ fieldname: 'content.hero.backgroundImage' }] as any,
      actor,
    ),
  ).rejects.toThrow('storage unavailable');
  expect((row.content as Obj).hero.backgroundImage).toBe('/existing.png');
  expect(x.repo.save).not.toHaveBeenCalled();
});
