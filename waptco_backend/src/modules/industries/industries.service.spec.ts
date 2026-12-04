/* eslint-disable @typescript-eslint/require-await */
jest.mock('@nestjs/typeorm', () => ({
  InjectRepository: () => () => undefined,
}));
jest.mock('@nestjs/config', () => ({ ConfigService: class {} }));
import { Repository } from 'typeorm';
import { AppException } from '../../common/errors/app.exception';
import { AdminEntity } from '../admins/entities/admin.entity';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { SolutionsMediaService } from '../solutions/solutions-media.service';
import { missingSolutionArabic } from '../solutions/solutions.validation';
import { IndustryInputDto, INDUSTRY_ICONS } from './dto/industry-input.dto';
import { IndustryEntity } from './entities/industry.entity';
import { defaultIndustries, INDUSTRY_KEYS } from './industries.defaults';
import { IndustriesService } from './industries.service';
import { validateIndustry } from './industries.validation';

const actor = {
  id: '00000000-0000-4000-8000-000000000001',
  fullName: 'Admin',
} as AdminEntity;
function complete(): IndustryInputDto {
  const data = defaultIndustries().industrial;
  data.shortDescription = { en: 'Short', ar: 'مختصر' };
  data.fullDescription = { en: 'Full', ar: 'كامل' };
  data.image = '/uploads/settings/11111111-1111-4111-8111-111111111111.png';
  const visit = (item: unknown): void => {
    if (Array.isArray(item)) {
      item.forEach(visit);
      return;
    }
    if (!item || typeof item !== 'object') return;
    const value = item as Record<string, unknown>;
    if ('en' in value && 'ar' in value && value.en) value.ar = 'ترجمة';
    else Object.values(value).forEach(visit);
  };
  visit(data);
  return data;
}
function setup() {
  const rows = new Map<string, IndustryEntity>(
    INDUSTRY_KEYS.map((key) => [
      key,
      { key, content: defaultIndustries()[key], updatedAt: new Date() },
    ]),
  );
  rows.set('industrial', {
    key: 'industrial',
    content: complete(),
    updatedAt: new Date(),
  });
  let failCommit = false;
  const media = {
    prepare: jest.fn(async () => ({ data: Buffer.from('x'), ext: '.png' })),
    write: jest.fn(
      async () => '/uploads/settings/22222222-2222-4222-8222-222222222222.png',
    ),
    remove: jest.fn(async () => undefined),
  };
  const activity = { record: jest.fn(async () => ({})) };
  const query = async (sql: string, args?: unknown[]) => {
    if (sql.startsWith('INSERT IGNORE')) {
      const key = args![0] as string;
      if (!rows.has(key))
        rows.set(key, {
          key,
          content: JSON.parse(args![1] as string) as IndustryInputDto,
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
        let key = '',
          pending: IndustryEntity | undefined;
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
          save: async (row: IndustryEntity) => {
            pending = structuredClone(row);
            return row;
          },
        };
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
  return {
    rows,
    media,
    activity,
    failCommit: () => {
      failCommit = true;
    },
    service: new IndustriesService(
      repo as unknown as Repository<IndustryEntity>,
      media as unknown as SolutionsMediaService,
      activity as unknown as ActivityLogService,
    ),
  };
}
describe('Industries', () => {
  it('seeds idempotently, retains edits, and returns fixed order, counts and links', async () => {
    const x = setup();
    x.rows.get('industrial')!.content.name.en = 'Updated name';
    await x.service.onModuleInit();
    await x.service.onModuleInit();
    const list = await x.service.list();
    expect(list.data.map((i) => [i.key, i.anchor, i.number])).toEqual([
      ['industrial', 'industrial', 1],
      ['potable', 'potable', 2],
      ['process', 'process', 3],
    ]);
    expect(list.data[0]).toMatchObject({
      name: { en: 'Updated name' },
      bulletsCount: 3,
      highlightsCount: 1,
      viewOnWebsite: '/en/industries/#industrial',
    });
    expect(list.data.map((i) => i.buttonLink)).toEqual([
      '/industries/#industrial',
      '/industries/#potable',
      '/industries/#process',
    ]);
    expect((await x.service.dashboard()).missingArabic).toBe(
      list.meta.missingArabic,
    );
    await expect(x.service.get('other')).rejects.toThrow();
  });
  it('aggregates section-specific errors, limits highlights and checks every icon', () => {
    const input = complete();
    input.shortName = { en: 'x'.repeat(21), ar: '' };
    input.bullets = [{ en: 'One', ar: '' }];
    input.buttonLink = '//evil';
    input.highlights = Array.from({ length: 3 }, () => ({
      icon: 'bad' as never,
      value: { en: '', ar: '' },
      label: { en: 'Text', ar: '' },
    }));
    try {
      validateIndustry(input, input.image, false);
      throw new Error('Expected validation error');
    } catch (error) {
      expect(error).toBeInstanceOf(AppException);
      expect(Object.keys((error as AppException).fields ?? {})).toEqual(
        expect.arrayContaining([
          'industryDetails.shortName.en',
          'industryDetails.bullets.0.ar',
          'tagAndHighlights.highlights',
          'tagAndHighlights.highlights.0.icon',
          'tagAndHighlights.highlights.0.value.en',
          'homeTab.buttonLink',
        ]),
      );
    }
    expect(missingSolutionArabic(input)).toBe(5);
    for (const icon of INDUSTRY_ICONS)
      expect(
        validateIndustry(
          { ...complete(), tagIcon: icon },
          complete().image,
          false,
        ).tagIcon,
      ).toBe(icon);
    for (const link of [
      '/industries/#industrial',
      '/industries/?q=one#potable',
      '/en/industries/#industrial',
      '/ar/industries/?q=one#potable',
      'https://example.test/?q=one#x',
    ])
      expect(
        validateIndustry(
          { ...complete(), buttonLink: link },
          complete().image,
          false,
        ).buttonLink,
      ).toBe(link);
    for (const link of [
      '//example.test',
      '/\\evil',
      '/%2fevil',
      'http://example.test',
    ])
      expect(() =>
        validateIndustry(
          { ...complete(), buttonLink: link },
          complete().image,
          false,
        ),
      ).toThrow();
    expect(() =>
      validateIndustry({ ...complete(), bullets: [] }, complete().image, false),
    ).toThrow();
    expect(() =>
      validateIndustry({ ...complete(), image: null }, complete().image, false),
    ).toThrow(AppException);
  });
  it('aggregates text and image errors without publishing or writing a file', async () => {
    const x = setup(),
      input = complete();
    input.name.ar = '';
    x.media.prepare.mockRejectedValueOnce(
      new Error('Image is larger than 5 MB.'),
    );
    try {
      await x.service.save(
        'industrial',
        input,
        { originalname: 'big.png' } as Express.Multer.File,
        actor,
      );
      throw new Error('Expected validation error');
    } catch (error) {
      expect(error).toBeInstanceOf(AppException);
      const fields = (error as AppException).fields ?? {};
      expect(fields['industryDetails.name.ar']).toEqual([
        'Arabic text is required.',
      ]);
      expect(fields['industryDetails.image']).toEqual([
        'Image is larger than 5 MB.',
      ]);
    }
    expect(x.rows.get('industrial')!.content.name.ar).not.toBe('');
    expect(x.media.write).not.toHaveBeenCalled();
    expect(x.activity.record).not.toHaveBeenCalled();
  });
  it('keeps ordered bullets and independent headings, and records the trusted actor once', async () => {
    const x = setup(),
      input = complete();
    input.bullets.reverse();
    input.name.en = 'Changed';
    input.sectionHeading.en = 'Heading';
    input.buttonLink = '/industries/?type=a#industrial';
    const result = await x.service.save('industrial', input, undefined, actor);
    expect(result).toMatchObject({
      key: 'industrial',
      anchor: 'industrial',
      name: { en: 'Changed' },
      sectionHeading: { en: 'Heading' },
      buttonLink: '/industries/?type=a#industrial',
    });
    expect((await x.service.list()).data[0].bullets[0].en).toBe(
      'Wastewater Reuse & ZLD',
    );
    expect(x.activity.record).toHaveBeenCalledTimes(1);
    expect(x.activity.record).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'content_updated',
        itemName: 'Changed',
        adminId: actor.id,
      }),
      expect.anything(),
    );
  });
  it('retains a saved image on a later text-only update', async () => {
    const x = setup();
    const firstSave = await x.service.save(
      'industrial',
      { ...complete(), image: null },
      { originalname: 'industry.png' } as Express.Multer.File,
      actor,
    );
    const retainedImage = firstSave.image;
    const secondInput = {
      ...complete(),
      image: retainedImage,
      name: { ...firstSave.name, en: 'Updated after image upload' },
    };

    const secondSave = await x.service.save(
      'industrial',
      secondInput,
      undefined,
      actor,
    );

    expect(secondSave.image).toBe(retainedImage);
    expect(x.rows.get('industrial')!.content.image).toBe(retainedImage);
    expect(x.media.prepare).toHaveBeenCalledTimes(1);
  });
  it('writes only after draft commit, retains the old image on failure, and reconciles failed publication', async () => {
    const x = setup(),
      input = complete(),
      file = { originalname: 'industry.png' } as Express.Multer.File;
    x.failCommit();
    await expect(
      x.service.save('industrial', input, file, actor),
    ).rejects.toThrow('commit failed');
    expect(x.media.write).not.toHaveBeenCalled();
    x.media.write.mockRejectedValueOnce(new Error('disk full'));
    await expect(
      x.service.save('industrial', input, file, actor),
    ).rejects.toThrow('Image storage failed');
    expect(x.rows.get('industrial')!.content.image).toBe(input.image);
    x.media.write.mockImplementationOnce(async () => {
      x.failCommit();
      return '/uploads/settings/22222222-2222-4222-8222-222222222222.png';
    });
    await expect(
      x.service.save('industrial', input, file, actor),
    ).rejects.toThrow('commit failed');
    expect(x.media.remove).toHaveBeenCalledWith(
      '/uploads/settings/22222222-2222-4222-8222-222222222222.png',
    );
    expect(x.rows.get('industrial')!.content.image).toBe(input.image);
    const result = await x.service.save('industrial', input, file, actor);
    expect(result.image).toContain('22222222');
    expect(x.media.remove).toHaveBeenCalledWith(input.image);
  });
});
