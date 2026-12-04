/* eslint-disable @typescript-eslint/require-await */
jest.mock('@nestjs/typeorm', () => ({
  InjectRepository: () => () => undefined,
}));
jest.mock('@nestjs/config', () => ({ ConfigService: class {} }));
import { Repository } from 'typeorm';
import { AppException } from '../../common/errors/app.exception';
import { AdminEntity } from '../admins/entities/admin.entity';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { ChemicalCatalogueService } from '../chemical-catalogue/chemical-catalogue.service';
import { SolutionInputDto } from './dto/solution-input.dto';
import { SolutionEntity } from './entities/solution.entity';
import {
  defaultSolutions,
  SOLUTION_KEYS,
  SolutionKey,
} from './solutions.defaults';
import { SolutionsMediaService } from './solutions-media.service';
import { SolutionsService } from './solutions.service';
import {
  missingSolutionArabic,
  validateSolution,
  validSolutionLink,
} from './solutions.validation';

const actor = {
  id: '00000000-0000-4000-8000-000000000001',
  fullName: 'Admin',
} as AdminEntity;
function complete(key: SolutionKey = 'technologies'): SolutionInputDto {
  const value = defaultSolutions()[key];
  const visit = (input: unknown) => {
    if (Array.isArray(input)) {
      input.forEach(visit);
      return;
    }
    if (!input || typeof input !== 'object') return;
    const item = input as Record<string, unknown>;
    if ('en' in item && 'ar' in item && item.en) item.ar = 'ترجمة';
    else Object.values(item).forEach(visit);
  };
  value.shortDescription = { en: 'Short', ar: 'مختصر' };
  value.fullDescription = { en: 'Full', ar: 'كامل' };
  for (const step of value.supportSteps ?? [])
    step.description = { en: 'Detail', ar: 'تفصيل' };
  value.image = '/uploads/settings/11111111-1111-4111-8111-111111111111.png';
  visit(value);
  return value;
}
function setup() {
  const rows = new Map<string, SolutionEntity>(
    SOLUTION_KEYS.map((key) => [
      key as string,
      { key, content: defaultSolutions()[key], updatedAt: new Date() },
    ]),
  );
  rows.set('technologies', {
    key: 'technologies',
    content: complete(),
    updatedAt: new Date(),
  });
  let failCommit = false;
  const activity = { record: jest.fn(async () => ({})) };
  const media = {
    prepare: jest.fn(async () => ({ data: Buffer.from('x'), ext: '.png' })),
    write: jest.fn(
      async () => '/uploads/settings/22222222-2222-4222-8222-222222222222.png',
    ),
    remove: jest.fn(async () => undefined),
  };
  const catalogue = {
    list: jest.fn(async () => ({
      data: [{ category: 'catalogue' }],
      meta: { updatedAt: 'date' },
    })),
  };
  const query = async (sql: string, args?: unknown[]) => {
    if (sql.startsWith('INSERT IGNORE')) {
      const key = args![0] as string;
      if (!rows.has(key))
        rows.set(key, {
          key,
          content: JSON.parse(args![1] as string) as SolutionInputDto,
          updatedAt: new Date(),
        });
    }
    return { affectedRows: 1 };
  };
  const repo = {
    find: async () => structuredClone([...rows.values()]),
    findOne: async ({ where }: { where: { key: string } }) =>
      structuredClone(rows.get(where.key) ?? null),
    manager: {
      query,
      transaction: async <T>(
        fn: (manager: unknown) => Promise<T>,
      ): Promise<T> => {
        let key = '';
        const inner = {
          createQueryBuilder: () => {
            const qb = {
              setLock: () => qb,
              where: (_sql: string, values: { key: string }) => {
                key = values.key;
                return qb;
              },
              getOne: async () => structuredClone(rows.get(key) ?? null),
            };
            return qb;
          },
          save: async (row: SolutionEntity) => {
            pending = structuredClone(row);
            return row;
          },
        };
        let pending: SolutionEntity | undefined;
        const result = await fn({ getRepository: () => inner, query });
        if (failCommit) {
          failCommit = false;
          throw new Error('commit failed');
        }
        if (pending) rows.set(pending.key, pending);
        return result;
      },
    },
  };
  const service = new SolutionsService(
    repo as unknown as Repository<SolutionEntity>,
    media as unknown as SolutionsMediaService,
    activity as unknown as ActivityLogService,
    catalogue as unknown as ChemicalCatalogueService,
  );
  return {
    rows,
    service,
    media,
    activity,
    catalogue,
    failCommit: () => {
      failCommit = true;
    },
  };
}
describe('Solutions', () => {
  it('initializes without overwriting, uses fixed keys and reads the separate catalogue', async () => {
    const x = setup();
    const input = complete();
    input.name.en = 'Changed';
    x.rows.set('technologies', {
      key: 'technologies',
      content: input,
      updatedAt: new Date(),
    });
    await x.service.onModuleInit();
    await x.service.onModuleInit();
    const list = await x.service.list();
    expect(list.data.map((r) => [r.key, r.anchor, r.number])).toEqual([
      ['technologies', 'technologies', 1],
      ['chemicals', 'chemicals', 2],
      ['support', 'support', 3],
    ]);
    expect(list.data[0].name.en).toBe('Changed');
    expect(list.data[0].viewOnWebsite).toBe('/en/solutions/#technologies');
    expect((await x.service.publicPage()).catalogue).toEqual({
      data: [{ category: 'catalogue' }],
      meta: { updatedAt: 'date' },
    });
    expect(x.catalogue.list).toHaveBeenCalledTimes(1);
    expect((await x.service.dashboard()).missingArabic).toBe(
      list.meta.missingArabic,
    );
  });
  it('aggregates bilingual, nested and length errors and rejects malformed links', () => {
    const input = complete();
    input.shortName = { en: 'a'.repeat(21), ar: '' };
    input.technologies = [{ en: 'One', ar: '' }];
    input.buttons = Array.from({ length: 3 }, () => ({
      label: { en: 'Link', ar: '' },
      link: '//outside',
    }));
    try {
      validateSolution('technologies', input, input.image, false);
      throw new Error('Expected validation error');
    } catch (error) {
      expect(error).toBeInstanceOf(AppException);
      expect(Object.keys((error as AppException).fields ?? {})).toEqual(
        expect.arrayContaining([
          'shortName.en',
          'shortName.ar',
          'technologies.0.ar',
          'buttons',
          'buttons.0.link',
        ]),
      );
    }
    expect(missingSolutionArabic(input)).toBe(5);
    for (const value of [
      '/contact/?type=technical-support',
      '/resources/?category=safety-documentation#x',
      'https://example.com/a',
    ])
      expect(validSolutionLink(value)).toBe(true);
    for (const value of [
      '//evil',
      '/\\evil',
      '/%2fexample',
      '/a/../b',
      'http://example.com',
      'https://user@example.com',
    ])
      expect(validSolutionLink(value)).toBe(false);
    const chemical = defaultSolutions().chemicals;
    try {
      validateSolution('chemicals', chemical, null, false);
      throw new Error('Expected validation error');
    } catch (error) {
      expect(error).toBeInstanceOf(AppException);
      expect(Object.keys((error as AppException).fields ?? {})).toEqual(
        expect.arrayContaining([
          'productCategories.0.name.ar',
          'productCategories.0.subTypes.0.ar',
          'image',
        ]),
      );
    }
  });
  it('returns exact bilingual field paths and configured limits for all solution sections', () => {
    const input = complete();
    input.name.en = 'x'.repeat(101);
    input.shortName = { en: 'x'.repeat(21), ar: 'x'.repeat(21) };
    input.menuLabel.ar = 'x'.repeat(21);
    input.cardTag.ar = 'x'.repeat(17);
    input.fullDescription.en = 'x'.repeat(5001);
    input.buttons[0].label.ar = 'x'.repeat(81);
    input.technologies![0].en = 'x'.repeat(201);

    try {
      validateSolution('technologies', input, input.image, false);
      throw new Error('Expected validation error');
    } catch (error) {
      expect(error).toBeInstanceOf(AppException);
      expect((error as AppException).fields).toMatchObject({
        'name.en': ['Maximum 100 characters.'],
        'shortName.en': ['Maximum 20 characters.'],
        'shortName.ar': ['Maximum 20 characters.'],
        'menuLabel.ar': ['Maximum 20 characters.'],
        'cardTag.ar': ['Maximum 16 characters.'],
        'fullDescription.en': ['Maximum 5000 characters.'],
        'buttons.0.label.ar': ['Maximum 80 characters.'],
        'technologies.0.en': ['Maximum 200 characters.'],
      });
    }
  });
  it('writes only after draft commit, retains old media on failure, and logs a successful save once', async () => {
    const x = setup(),
      input = complete(),
      file = { originalname: 'logo.png' } as Express.Multer.File;
    x.failCommit();
    await expect(
      x.service.save('technologies', input, file, actor),
    ).rejects.toThrow('commit failed');
    expect(x.media.write).not.toHaveBeenCalled();
    x.media.write.mockRejectedValueOnce(new Error('disk full'));
    await expect(
      x.service.save('technologies', input, file, actor),
    ).rejects.toThrow('Image storage failed');
    expect(x.rows.get('technologies')!.content.image).toBe(input.image);
    expect(x.activity.record).not.toHaveBeenCalled();
    const saved = await x.service.save('technologies', input, file, actor);
    expect(saved.image).toContain('22222222');
    expect(x.media.remove).toHaveBeenCalledWith(input.image);
    expect(x.activity.record).toHaveBeenCalledTimes(1);
    expect(x.activity.record).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'content_updated',
        adminId: actor.id,
        itemName: input.name.en,
      }),
      expect.anything(),
    );
    expect(saved.anchor).toBe('technologies');
  });
  it('preserves ordered categories and derives reordered step numbers', async () => {
    const x = setup();
    const chemical = complete('chemicals');
    chemical.image = null;
    chemical.productCategories!.reverse();
    chemical.productCategories![0].subTypes.reverse();
    const savedChemical = await x.service.save(
      'chemicals',
      chemical,
      { originalname: 'chemical.png' } as Express.Multer.File,
      actor,
    );
    expect(savedChemical.productCategories?.[0].name.en).toBe('Cleaners');
    expect(savedChemical.productCategories?.[0].subTypes[0].en).toBe(
      'Alkaline',
    );
    const support = complete('support');
    support.image = null;
    support.supportSteps!.reverse();
    support.shortName = { en: 'New column', ar: 'عمود' };
    const savedSupport = await x.service.save(
      'support',
      support,
      { originalname: 'support.png' } as Express.Multer.File,
      actor,
    );
    expect(savedSupport.supportSteps?.[0]).toMatchObject({
      title: { en: 'Ongoing Optimization' },
      number: 1,
    });
    expect(savedSupport.shortName.en).toBe('New column');
    expect(savedSupport.anchor).toBe('support');
  });
  it('cleans up the new image when the publishing commit fails', async () => {
    const x = setup(),
      input = complete();
    x.media.write.mockImplementationOnce(async () => {
      x.failCommit();
      return '/uploads/settings/22222222-2222-4222-8222-222222222222.png';
    });
    await expect(
      x.service.save(
        'technologies',
        input,
        { originalname: 'image.png' } as Express.Multer.File,
        actor,
      ),
    ).rejects.toThrow('commit failed');
    expect(x.rows.get('technologies')?.content.image).toBe(input.image);
    expect(x.media.remove).toHaveBeenCalledWith(
      '/uploads/settings/22222222-2222-4222-8222-222222222222.png',
    );
    expect(x.media.remove).not.toHaveBeenCalledWith(input.image);
  });
  it('publishes independent name, heading and short name without changing its anchor', async () => {
    const x = setup(),
      input = complete();
    input.name = { en: 'Menu and footer', ar: 'القائمة' };
    input.sectionHeading = { en: 'Section title', ar: 'القسم' };
    input.shortName = { en: 'Column', ar: 'العمود' };
    await x.service.save('technologies', input, undefined, actor);
    const item = (await x.service.publicPage()).solutions[0];
    expect(item).toMatchObject({
      anchor: 'technologies',
      name: input.name,
      sectionHeading: input.sectionHeading,
      shortName: input.shortName,
    });
    expect(x.media.write).not.toHaveBeenCalled();
  });
});
