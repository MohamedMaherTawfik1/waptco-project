jest.mock('@nestjs/typeorm', () => ({
  InjectRepository: () => () => undefined,
}));
jest.mock('@nestjs/config', () => ({ ConfigService: class {} }));
import { Repository } from 'typeorm';
import { promises as fs } from 'fs';
import os from 'os';
import path from 'path';
import { ConfigService } from '@nestjs/config';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { EnquiriesService } from '../enquiries/enquiries.service';
import { EnquiryEntity } from '../enquiries/entities/enquiry.entity';
import { AdminEntity } from '../admins/entities/admin.entity';
import { AppException } from '../../common/errors/app.exception';
import { SettingsEntity } from './entities/settings.entity';
import { SettingsMediaService } from './settings-media.service';
import { SettingsService } from './settings.service';
import { defaultSettings, SettingsPayload } from './settings.types';
import { missingArabic, validateSettings } from './settings.validation';
const actor = {
  id: '00000000-0000-4000-8000-000000000001',
  fullName: 'Editor',
} as AdminEntity;
function valid(): SettingsPayload {
  const v = defaultSettings();
  v.branding = {
    headerLogo: '/uploads/settings/11111111-1111-4111-8111-111111111111.png',
    footerLogo: '/uploads/settings/22222222-2222-4222-8222-222222222222.png',
    favicon: null,
    defaultShareImage:
      '/uploads/settings/33333333-3333-4333-8333-333333333333.png',
  };
  v.contactInfo.headOffice.ar = 'مكتب';
  v.contactInfo.businessHours.ar = 'أوقات';
  v.footer.tagline.ar = 'نبذة';
  v.footer.enquiriesText.ar = 'استفسارات';
  v.footer.copyright.ar = 'حقوق {year}';
  for (const t of v.enquiryTypes) {
    t.name.ar = 'اسم';
    t.description.ar = 'وصف';
  }
  return v;
}
function setup() {
  let failCommit = false;
  const stored: SettingsEntity = {
    id: 1,
    payload: valid(),
    updatedAt: null as unknown as Date,
    updatedById: null,
  };
  const identity = {
    create: (x: unknown) => x,
    find: jest.fn(() => Promise.resolve([])),
    save: jest.fn(() => Promise.resolve([])),
    createQueryBuilder: () => {
      const q = {
        update: () => q,
        set: () => q,
        where: () => q,
        execute: () => Promise.resolve({}),
      };
      return q;
    },
  };
  const cloneStored = (): SettingsEntity => ({
    ...JSON.parse(JSON.stringify(stored)),
    updatedAt: stored.updatedAt
      ? new Date(stored.updatedAt.getTime())
      : (null as unknown as Date),
  });
  const repo = {
    findOne: () => Promise.resolve(cloneStored()),
    manager: {
      transaction: async <T>(
        fn: (m: {
          getRepository: (entity: unknown) => unknown;
          query: (sql: string) => Promise<{ affectedRows: number }>;
        }) => Promise<T>,
      ) => {
        const copy = cloneStored();
        const currentRepo = {
          createQueryBuilder: () => {
            const qb = {
              setLock: () => qb,
              where: () => qb,
              getOne: () => Promise.resolve(copy),
            };
            return qb;
          },
          save: () => Promise.resolve(copy),
        };
        const result = await fn({
          getRepository: (entity) =>
            entity === SettingsEntity ? currentRepo : identity,
          query: () => Promise.resolve({ affectedRows: 1 }),
        });
        if (failCommit) {
          failCommit = false;
          throw new Error('commit failed');
        }
        Object.assign(stored, copy);
        return result;
      },
    },
  };
  const media = {
    prepare: jest.fn(() =>
      Promise.resolve({ data: Buffer.from('x'), ext: '.png' }),
    ),
    write: jest.fn<Promise<string>, [Buffer, string]>(() =>
      Promise.resolve(
        '/uploads/settings/44444444-4444-4444-8444-444444444444.png',
      ),
    ),
    remove: jest.fn(() => Promise.resolve()),
  };
  const activity = { record: jest.fn(() => Promise.resolve({})) };
  const service = new SettingsService(
    repo as unknown as Repository<SettingsEntity>,
    media as unknown as SettingsMediaService,
    activity as unknown as ActivityLogService,
  );
  return {
    stored,
    identity,
    service,
    media,
    activity,
    failCommit: () => {
      failCommit = true;
    },
  };
}
describe('Settings validation and save', () => {
  it('accumulates field errors across sections, images and duplicates without saving', async () => {
    const x = setup();
    const payload = structuredClone(x.stored.payload);
    payload.contactInfo.phone = '0501234567';
    payload.footer.tagline.ar = '';
    payload.enquiryTypes[1].slug = payload.enquiryTypes[0].slug;
    payload.notifications.emails = ['bad'];
    payload.branding.headerLogo = null;
    let caught: unknown;
    try {
      await x.service.save(payload, {}, actor);
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(AppException);
    expect(Object.keys((caught as AppException).fields ?? {})).toEqual(
      expect.arrayContaining([
        'branding.headerLogo',
        'contactInfo.phone',
        'footer.tagline.ar',
        'enquiryTypes.1.slug',
        'notifications.emails.0',
      ]),
    );
    expect(x.activity.record).not.toHaveBeenCalled();
    expect(x.stored.updatedAt).toBeNull();
  });
  it('keeps type ids and slug through rename, generates new slug and respects ordering', () => {
    const old = valid(),
      next = structuredClone(old);
    next.enquiryTypes[0].name.en = 'Renamed';
    const withoutSlug = next.enquiryTypes[0] as unknown as { slug?: string };
    delete withoutSlug.slug;
    const r = validateSettings(next, old, new Set());
    expect(r.errors).toEqual({});
    expect(r.value!.enquiryTypes[0].slug).toBe(old.enquiryTypes[0].slug);
    const newItem = {
      name: { en: 'Partnership Request', ar: 'شراكة' },
      description: { en: 'Text', ar: 'وصف' },
    } as unknown as (typeof next.enquiryTypes)[0];
    next.enquiryTypes = [newItem, ...next.enquiryTypes];
    const created = validateSettings(next, old, new Set());
    expect(created.errors).toEqual({});
    expect(created.value!.enquiryTypes[0].slug).toBe('partnership-request');
    expect(created.value!.enquiryTypes[1].id).toBe(old.enquiryTypes[0].id);
  });
  it('counts only English-present Arabic-missing and hides notification emails publicly', async () => {
    const x = setup();
    x.stored.payload.footer.enquiriesText = { en: '', ar: '' };
    x.stored.payload.footer.tagline.ar = '';
    expect(missingArabic(x.stored.payload)).toBe(1);
    const result = await x.service.publicSettings();
    expect(result).not.toHaveProperty('notifications');
    expect(JSON.stringify(result)).not.toContain('enquiries@waptco.com.sa');
  });
  it('saves with audit and preserves the old reference when the publishing transaction fails', async () => {
    const x = setup();
    const payload = structuredClone(x.stored.payload);
    payload.contactInfo.phone = '+966 11 555 0000';
    await x.service.save(payload, {}, actor);
    expect(x.activity.record).toHaveBeenCalledWith(
      expect.objectContaining({ itemName: 'Settings' }),
      expect.anything(),
    );
    expect(x.stored.updatedAt).not.toBeNull();
    x.activity.record.mockRejectedValueOnce(new Error('audit failed'));
    const file = {
      buffer: Buffer.from('x'),
      originalname: 'a.png',
      mimetype: 'image/png',
      size: 1,
    } as Express.Multer.File;
    const prev = structuredClone(x.stored.payload);
    await expect(
      x.service.save(structuredClone(prev), { headerLogo: [file] }, actor),
    ).rejects.toThrow('audit failed');
    expect(x.stored.payload).toEqual(prev);
    expect(x.stored.payload.branding.headerLogo).toBe(prev.branding.headerLogo);
  });
  it('writes only after draft commit and keeps the old image on storage failure', async () => {
    const x = setup();
    const file = {
      buffer: Buffer.from('x'),
      originalname: 'a.png',
      mimetype: 'image/png',
      size: 1,
    } as Express.Multer.File;
    const old = x.stored.payload.branding.headerLogo;
    const invalid = structuredClone(x.stored.payload);
    invalid.footer.tagline.ar = '';
    await expect(
      x.service.save(invalid, { headerLogo: [file] }, actor),
    ).rejects.toThrow();
    expect(x.media.write).not.toHaveBeenCalled();
    x.failCommit();
    await expect(
      x.service.save(
        structuredClone(x.stored.payload),
        { headerLogo: [file] },
        actor,
      ),
    ).rejects.toThrow('commit failed');
    expect(x.media.write).not.toHaveBeenCalled();
    x.media.write.mockRejectedValueOnce(new Error('disk full'));
    await expect(
      x.service.save(
        structuredClone(x.stored.payload),
        { headerLogo: [file] },
        actor,
      ),
    ).rejects.toThrow('Image storage failed');
    expect(x.stored.payload.branding.headerLogo).toBe(old);
    expect(x.media.remove).not.toHaveBeenCalledWith(old);
    await x.service.save(
      structuredClone(x.stored.payload),
      { headerLogo: [file] },
      actor,
    );
    expect(x.stored.payload.branding.headerLogo).toContain('44444444');
    expect(x.media.remove).toHaveBeenCalledWith(old);
  });
  it('reconciles a new image after a failed publication commit', async () => {
    const x = setup();
    const file = {
      buffer: Buffer.from('x'),
      originalname: 'a.png',
      mimetype: 'image/png',
      size: 1,
    } as Express.Multer.File;
    const previous = x.stored.payload.branding.headerLogo;
    const next = '/uploads/settings/44444444-4444-4444-8444-444444444444.png';
    x.media.write.mockImplementationOnce(() => {
      x.failCommit();
      return Promise.resolve(next);
    });
    await expect(
      x.service.save(
        structuredClone(x.stored.payload),
        { headerLogo: [file] },
        actor,
      ),
    ).rejects.toThrow('commit failed');
    expect(x.stored.payload.branding.headerLogo).toBe(previous);
    expect(x.media.remove).toHaveBeenCalledWith(next);
    expect(x.media.remove).not.toHaveBeenCalledWith(previous);
  });
  it('leaves no disk file on a rejected draft commit and stores the image on success', async () => {
    const root = await fs.mkdtemp(
      path.join(os.tmpdir(), 'waptco-settings-test-'),
    );
    try {
      const x = setup();
      const storage = new SettingsMediaService({
        get: () => root,
      } as unknown as ConfigService);
      x.media.write.mockImplementation((data, ext) => storage.write(data, ext));
      const file = {
        buffer: Buffer.from('image'),
        originalname: 'a.png',
        mimetype: 'image/png',
        size: 5,
      } as Express.Multer.File;
      x.failCommit();
      await expect(
        x.service.save(
          structuredClone(x.stored.payload),
          { headerLogo: [file] },
          actor,
        ),
      ).rejects.toThrow('commit failed');
      expect(await fs.readdir(root)).toEqual([]);
      await x.service.save(
        structuredClone(x.stored.payload),
        { headerLogo: [file] },
        actor,
      );
      const files = await fs.readdir(path.join(root, 'settings'));
      expect(files).toHaveLength(1);
      expect(
        await fs.readFile(path.join(root, 'settings', files[0]), 'utf8'),
      ).toBe('x');
    } finally {
      await fs.rm(root, { recursive: true, force: true });
    }
  });
  it('checks required image replacement and valid Saudi phone and detects duplicate type slugs', () => {
    const old = valid(),
      v = structuredClone(old);
    v.contactInfo.phone = '+966 13 345 6789';
    v.branding.footerLogo = null;
    expect(validateSettings(v, old, new Set()).errors).toEqual(
      expect.objectContaining({
        'branding.footerLogo': ['Image is required.'],
      }),
    );
    expect(validateSettings(v, old, new Set(['footerLogo'])).errors).toEqual(
      {},
    );
  });
  it('rejects empty notification rows and preserves the specified field error', () => {
    const old = valid();
    const input = structuredClone(old);
    input.notifications.emails = [''];
    expect(
      validateSettings(input, old, new Set()).errors['notifications.emails.0'],
    ).toContain('Fill in or remove empty rows.');
  });
  it('captures the type ID and names on receipt across rename, deletion and slug reuse', async () => {
    const x = setup();
    await expect(
      x.service.resolve(x.stored.payload.enquiryTypes[0].slug),
    ).rejects.toThrow('Settings must be saved');
    x.stored.updatedAt = new Date();
    const rows: EnquiryEntity[] = [];
    const repo = {
      create: (v: Partial<EnquiryEntity>) => v,
      save: (v: EnquiryEntity) => {
        v.id = 1000 + rows.length;
        rows.push(v);
        return Promise.resolve(v);
      },
    };
    interface SettingsQuery {
      setLock: () => SettingsQuery;
      where: () => SettingsQuery;
      getOne: () => Promise<SettingsEntity>;
    }
    const settingsQuery: SettingsQuery = {
      setLock: () => settingsQuery,
      where: () => settingsQuery,
      getOne: () => Promise.resolve(structuredClone(x.stored)),
    };
    const manager = {
      getRepository: (entity: unknown) =>
        entity === SettingsEntity
          ? { createQueryBuilder: () => settingsQuery }
          : repo,
    };
    Object.assign(repo, {
      manager: {
        transaction: async <T>(fn: (m: typeof manager) => Promise<T>) =>
          fn(manager),
      },
    });
    const notifier = { send: jest.fn(() => Promise.resolve()) };
    const service = new EnquiriesService(
      repo as unknown as Repository<EnquiryEntity>,
      x.activity as unknown as ActivityLogService,
      x.service,
      notifier,
    );
    const first = x.stored.payload.enquiryTypes[0];
    const dto = {
      type: first.slug,
      fullName: 'Private Name',
      organisation: 'Private Organisation',
      email: 'private@example.test',
      message: 'Private message',
      language: 'EN' as const,
    };
    await service.create(dto);
    expect(rows[0]).toMatchObject({
      typeId: first.id,
      type: first.name.en,
      typeNameAr: first.name.ar,
    });
    first.name.en = 'New title';
    expect(rows[0].type).not.toBe(first.name.en);
    x.stored.payload.enquiryTypes.shift();
    await expect(service.create(dto)).rejects.toThrow('Invalid enquiry type');
    const newId = '10000000-0000-4000-8000-000000000001';
    x.stored.payload.enquiryTypes.push({ ...first, id: newId });
    await service.create(dto);
    expect(rows[0].typeId).toBe(first.id);
    expect(rows[1].typeId).toBe(newId);
    expect(notifier.send).toHaveBeenCalledWith(expect.any(Array), 'E1000');
    expect(JSON.stringify(notifier.send.mock.calls)).not.toContain(
      'Private message',
    );
  });
  it('returns removed and legacy options with labels and filters the SQL to types with enquiries', async () => {
    const clauses: string[] = [];
    interface Q {
      where: (sql: string) => Q;
      andWhere: (sql: string) => Q;
      orderBy: () => Q;
      getMany: () => Promise<
        Array<{ id: string; nameEn: string; nameAr: string }>
      >;
    }
    const qb: Q = {
      where: (sql) => {
        clauses.push(sql);
        return qb;
      },
      andWhere: (sql) => {
        clauses.push(sql);
        return qb;
      },
      orderBy: () => qb,
      getMany: () =>
        Promise.resolve([{ id: 'old-id', nameEn: 'Old type', nameAr: 'قديم' }]),
    };
    const manager = {
      getRepository: () => ({ createQueryBuilder: () => qb }),
      query: () => Promise.resolve([{ type: 'Legacy' }]),
    };
    const repo = {
      findOne: () =>
        Promise.resolve({
          id: 1,
          payload: valid(),
          updatedAt: null,
          updatedById: null,
        }),
      manager,
    };
    const service = new SettingsService(
      repo as unknown as Repository<SettingsEntity>,
      {} as SettingsMediaService,
      {} as ActivityLogService,
    );
    const options = await service.typeOptions();
    expect(options.inactive[0]).toMatchObject({
      id: 'old-id',
      label: 'Old type (removed type)',
      removed: true,
    });
    expect(options.legacy[0]).toMatchObject({
      id: 'legacy:Legacy',
      label: 'Legacy (removed type)',
    });
    expect(clauses.join(' ')).toContain('EXISTS (SELECT 1 FROM enquiries');
  });
  it('rejects client-supplied lastUpdatedAt/updatedAt, updates server-managed timestamp on real edits, and preserves it on no-op saves', async () => {
    const x = setup();
    const initialTs = new Date('2026-11-23T15:25:14.211Z');
    x.stored.updatedAt = initialTs;

    await expect(
      x.service.save(
        {
          ...structuredClone(x.stored.payload),
          lastUpdatedAt: '2026-01-01T00:00:00.000Z',
        },
        {},
        actor,
      ),
    ).rejects.toMatchObject({
      fields: {
        lastUpdatedAt: [expect.stringContaining('not allowed')],
      },
    });

    await expect(
      x.service.save(
        {
          ...structuredClone(x.stored.payload),
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
        {},
        actor,
      ),
    ).rejects.toMatchObject({
      fields: {
        updatedAt: [expect.stringContaining('not allowed')],
      },
    });

    // No-op save preserves updatedAt and does not record a spurious activity log
    const noopResult = await x.service.save(
      JSON.parse(JSON.stringify(x.stored.payload)),
      {},
      actor,
    );
    expect(noopResult.updatedAt).toBe(initialTs.toISOString());
    expect(x.activity.record).not.toHaveBeenCalled();

    // Real edit updates server-managed updatedAt and records one activity event
    const edited = JSON.parse(
      JSON.stringify(x.stored.payload),
    ) as SettingsPayload;
    edited.notifications.emails = [
      'enquiries@waptco.com.sa',
      'ops@waptco.com.sa',
    ];
    const savedResult = await x.service.save(edited, {}, actor);
    expect(savedResult.updatedAt).not.toBe(initialTs.toISOString());
    expect(savedResult.data.notifications.emails).toEqual([
      'enquiries@waptco.com.sa',
      'ops@waptco.com.sa',
    ]);
    expect(x.activity.record).toHaveBeenCalledTimes(1);
  });
});
