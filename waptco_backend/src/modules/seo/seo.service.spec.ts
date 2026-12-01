/* eslint-disable @typescript-eslint/require-await */
jest.mock('@nestjs/typeorm', () => ({
  InjectRepository: () => () => undefined,
}));
jest.mock('@nestjs/config', () => ({ ConfigService: class {} }));
import { ConfigService } from '@nestjs/config';
import { Repository } from 'typeorm';
import { AppException } from '../../common/errors/app.exception';
import { AdminEntity } from '../admins/entities/admin.entity';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { SettingsService } from '../settings/settings.service';
import { SolutionsMediaService } from '../solutions/solutions-media.service';
import { SeoInputDto } from './dto/seo-input.dto';
import { SeoPageEntity } from './entities/seo-page.entity';
import { defaultSeo, SEO_PAGES } from './seo.defaults';
import { SeoService } from './seo.service';
import {
  baseTitle,
  fullTitle,
  missingSeoArabic,
  validateSeo,
} from './seo.validation';

const actor = {
  id: '00000000-0000-4000-8000-000000000001',
  fullName: 'Admin',
} as AdminEntity;
const complete = (): SeoInputDto => ({
  metaTitle: { en: 'Technical Resources', ar: 'الموارد' },
  metaDescription: { en: 'Description', ar: 'الوصف' },
  image: null,
  imageName: null,
});
function setup() {
  const initialUpdatedAt = new Date('2026-11-01T10:00:00.000Z');
  const rows = new Map<string, SeoPageEntity>(
    SEO_PAGES.map((page) => [
      page.key,
      { key: page.key, content: defaultSeo(), updatedAt: initialUpdatedAt },
    ]),
  );
  rows.set('resources', {
    key: 'resources',
    content: complete(),
    updatedAt: initialUpdatedAt,
  });
  let failCommit = false,
    fallback: string | null = '/uploads/default.png',
    site: string | undefined = 'https://www.example.test';
  const settings = {
    publicSettings: jest.fn(async () => ({
      branding: { defaultShareImage: fallback },
    })),
  };
  const activity = { record: jest.fn(async () => ({})) };
  const media = {
    prepare: jest.fn(async () => ({ data: Buffer.from('x'), ext: '.png' })),
    write: jest.fn(
      async () => '/uploads/settings/22222222-2222-4222-8222-222222222222.png',
    ),
    remove: jest.fn(async () => undefined),
  };
  const query = async (sql: string, args?: unknown[]) => {
    if (sql.startsWith('INSERT IGNORE')) {
      const key = args![0] as string;
      if (!rows.has(key))
        rows.set(key, {
          key,
          content: JSON.parse(args![1] as string) as SeoInputDto,
          updatedAt: new Date(),
        });
    }
    return { affectedRows: 1 };
  };
  const repo = {
    findOne: async ({ where }: { where: { key: string } }) =>
      structuredClone(rows.get(where.key) ?? null),
    manager: {
      query,
      transaction: async <T>(
        fn: (manager: unknown) => Promise<T>,
      ): Promise<T> => {
        let key = '',
          pending: SeoPageEntity | undefined;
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
          save: async (row: SeoPageEntity) => {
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
  const config = { get: () => site };
  const service = new SeoService(
    repo as unknown as Repository<SeoPageEntity>,
    settings as unknown as SettingsService,
    media as unknown as SolutionsMediaService,
    activity as unknown as ActivityLogService,
    config as unknown as ConfigService,
  );
  return {
    service,
    rows,
    media,
    activity,
    setFallback: (value: string | null) => {
      fallback = value;
    },
    setSite: (value: string | undefined) => {
      site = value;
    },
    failCommit: () => {
      failCommit = true;
    },
  };
}
describe('SEO', () => {
  it('seeds without overwriting and returns seven fixed pages and routes', async () => {
    const x = setup();
    await x.service.onModuleInit();
    await x.service.onModuleInit();
    const list = await x.service.list();
    expect(list.data.map((item) => item.key)).toEqual([
      'home',
      'about',
      'solutions',
      'industries',
      'partners',
      'resources',
      'contact',
    ]);
    expect(list.data[0].paths).toEqual({ en: '/en/home', ar: '/ar/home' });
    expect(list.data[1].paths).toEqual({ en: '/en/about/', ar: '/ar/about/' });
    expect(await x.service.publicPage('home', 'en')).toMatchObject({
      key: 'home',
      path: '/en/home',
    });
    expect(await x.service.publicPage('home', 'ar')).toMatchObject({
      key: 'home',
      path: '/ar/home',
    });
    expect(list.data[5].fullTitle.en).toBe('Technical Resources | WAPTCO');
    expect(list.data[5].fullTitleLength.en).toBe(28);
    expect((await x.service.dashboard()).missingArabic).toBe(
      list.meta.missingArabic,
    );
    expect(list.meta.missingArabic).toBe(12);
    expect(
      missingSeoArabic({
        metaTitle: { en: 'Title', ar: '' },
        metaDescription: { en: 'Desc', ar: '' },
        image: null,
        imageName: null,
      }),
    ).toBe(2);
    expect(
      missingSeoArabic({
        metaTitle: { en: 'Title', ar: '   ' },
        metaDescription: { en: 'Desc', ar: '\t\n ' },
        image: null,
        imageName: null,
      }),
    ).toBe(2);
    expect(
      missingSeoArabic({
        metaTitle: { en: 'Title', ar: 'عنوان' },
        metaDescription: { en: 'Desc', ar: '   ' },
        image: null,
        imageName: null,
      }),
    ).toBe(1);
    expect(
      missingSeoArabic({
        metaTitle: { en: 'Title', ar: 'عنوان' },
        metaDescription: { en: 'Desc', ar: 'وصف' },
        image: null,
        imageName: null,
      }),
    ).toBe(0);
  });
  it('validates both languages and lengths and never duplicates the suffix', () => {
    const valid = complete();
    valid.metaTitle = { en: 'x'.repeat(51), ar: 'ع'.repeat(51) };
    valid.metaDescription = { en: 'x'.repeat(160), ar: 'ع'.repeat(160) };
    const result = validateSeo(valid, null);
    expect(Array.from(fullTitle(result.metaTitle.en))).toHaveLength(60);
    expect(baseTitle('Technical Resources | WAPTCO | WAPTCO')).toBe(
      'Technical Resources',
    );
    expect(fullTitle('Technical Resources | WAPTCO')).toBe(
      'Technical Resources | WAPTCO',
    );
    valid.metaTitle = { en: 'x'.repeat(52), ar: 'ع'.repeat(52) };
    valid.metaDescription = { en: 'x'.repeat(161), ar: 'ع'.repeat(161) };
    try {
      validateSeo(valid, null);
      throw new Error('Expected validation');
    } catch (error) {
      expect(error).toBeInstanceOf(AppException);
      expect(Object.keys((error as AppException).fields ?? {})).toEqual(
        expect.arrayContaining([
          'metaTitle.en',
          'metaTitle.ar',
          'metaDescription.en',
          'metaDescription.ar',
        ]),
      );
    }
  });
  it('uses own image or the current Settings fallback dynamically and null when missing', async () => {
    const x = setup();
    expect(await x.service.get('resources')).toMatchObject({
      imageSource: 'Default',
      effectiveImage: '/uploads/default.png',
    });
    x.setFallback('/uploads/changed.png');
    expect(await x.service.publicPage('resources', 'ar')).toMatchObject({
      image: '/uploads/changed.png',
      title: 'الموارد | WAPTCO',
    });
    x.rows.get('resources')!.content.image = '/uploads/own.png';
    expect(await x.service.get('resources')).toMatchObject({
      imageSource: 'Own image',
      effectiveImage: '/uploads/own.png',
    });
    x.rows.get('resources')!.content.image = null;
    x.setFallback(null);
    expect((await x.service.get('resources')).effectiveImage).toBeNull();
  });
  it('handles upload failures, final commit and image removal with one audit per successful save', async () => {
    const x = setup(),
      old = '/uploads/settings/11111111-1111-4111-8111-111111111111.png',
      file = { originalname: 'share.png' } as Express.Multer.File;
    x.rows.get('resources')!.content.image = old;
    const input = { ...complete(), image: old };
    x.failCommit();
    await expect(
      x.service.save('resources', input, file, actor),
    ).rejects.toThrow('commit failed');
    expect(x.media.write).not.toHaveBeenCalled();
    x.media.write.mockRejectedValueOnce(new Error('disk full'));
    await expect(
      x.service.save('resources', input, file, actor),
    ).rejects.toThrow('Image storage failed');
    expect(x.rows.get('resources')!.content.image).toBe(old);
    const saved = await x.service.save('resources', input, file, actor);
    expect(saved.imageSource).toBe('Own image');
    expect(x.activity.record).toHaveBeenCalledTimes(1);
    expect(x.activity.record).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'seo_updated',
        itemName: 'Resources',
        adminId: actor.id,
      }),
      expect.anything(),
    );
    const removed = await x.service.save(
      'resources',
      { ...complete(), image: null },
      undefined,
      actor,
    );
    expect(removed).toMatchObject({
      imageSource: 'Default',
      effectiveImage: '/uploads/default.png',
    });
    expect(x.media.remove).toHaveBeenCalledWith(saved.image);
  });
  it('removes a custom OG image via removeImage, restores default fallback, and treats repeat removal as a no-op', async () => {
    const x = setup();
    const customUrl =
      '/uploads/settings/99999999-9999-4999-8999-999999999999.png';
    x.rows.get('resources')!.content.image = customUrl;
    x.rows.get('resources')!.content.imageName = 'custom-og.png';

    const removed = await x.service.removeImage('resources', actor);
    expect(removed).toMatchObject({
      key: 'resources',
      image: null,
      imageName: null,
      imageSource: 'Default',
      effectiveImage: '/uploads/default.png',
    });
    expect(await x.service.publicPage('resources', 'en')).toMatchObject({
      key: 'resources',
      image: '/uploads/default.png',
    });
    expect(x.media.remove).toHaveBeenCalledTimes(1);
    expect(x.media.remove).toHaveBeenCalledWith(customUrl);
    expect(x.activity.record).toHaveBeenCalledTimes(1);

    // Second removeImage when already null is a clean no-op
    const repeated = await x.service.removeImage('resources', actor);
    expect(repeated).toMatchObject({
      image: null,
      imageSource: 'Default',
      effectiveImage: '/uploads/default.png',
    });
    expect(x.media.remove).toHaveBeenCalledTimes(1);
    expect(x.activity.record).toHaveBeenCalledTimes(1);
  });
  it('rolls back publication and reconciles a new image if the final commit fails', async () => {
    const x = setup();
    const old = '/uploads/settings/11111111-1111-4111-8111-111111111111.png';
    const next = '/uploads/settings/22222222-2222-4222-8222-222222222222.png';
    x.rows.get('resources')!.content.image = old;
    x.media.write.mockImplementationOnce(async () => {
      x.failCommit();
      return next;
    });
    await expect(
      x.service.save(
        'resources',
        { ...complete(), image: old },
        { originalname: 'share.png' } as Express.Multer.File,
        actor,
      ),
    ).rejects.toThrow('commit failed');
    expect(x.rows.get('resources')!.content.image).toBe(old);
    expect(x.media.remove).toHaveBeenCalledWith(next);
    expect(x.media.remove).not.toHaveBeenCalledWith(old);
  });
  it('builds 14 absolute sitemap URLs and robots from an explicitly configured origin', () => {
    const x = setup(),
      sitemap = x.service.sitemap();
    expect(sitemap.match(/<loc>/g) ?? []).toHaveLength(14);
    expect(sitemap).toContain('<loc>https://www.example.test/en/home</loc>');
    expect(sitemap).toContain('<loc>https://www.example.test/ar/home</loc>');
    expect(sitemap).toContain('https://www.example.test/ar/contact/');
    expect(x.service.robots()).toContain(
      'Sitemap: https://www.example.test/sitemap.xml',
    );
    for (const invalid of [
      undefined,
      'https://example.test/subpath',
      'javascript:alert(1)',
      'https://user@example.test',
    ]) {
      x.setSite(invalid);
      expect(() => x.service.sitemap()).toThrow('PUBLIC_SITE_URL');
    }
  });
});
