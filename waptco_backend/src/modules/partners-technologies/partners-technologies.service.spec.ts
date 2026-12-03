import 'reflect-metadata';
/* eslint-disable @typescript-eslint/require-await, @typescript-eslint/no-unsafe-assignment */
jest.mock('@nestjs/config', () => ({ ConfigService: class {} }));
jest.mock('@nestjs/typeorm', () => ({
  InjectRepository: () => () => undefined,
}));
import { randomUUID } from 'crypto';
import { promises as fs } from 'fs';
import os from 'os';
import path from 'path';
import sharp from 'sharp';
import { ConfigService } from '@nestjs/config';
import { SettingsMediaService } from '../settings/settings-media.service';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { Repository } from 'typeorm';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { AdminEntity } from '../admins/entities/admin.entity';
import { PartnerInputDto, PartnerQueryDto } from './dto/partner-input.dto';
import { PartnerEntity } from './entities/partner.entity';
import { TechnologyCategoryEntity } from './entities/technology-category.entity';
import { PartnersMediaService } from './partners-media.service';
import { PartnersTechnologiesService } from './partners-technologies.service';
class FakeRepo<
  T extends { id: string; deletedAt: Date | null; order: number },
> {
  rows: T[] = [];
  create() {
    return { id: randomUUID(), deletedAt: null } as T;
  }
  async save(row: T) {
    const index = this.rows.findIndex((x) => x.id === row.id);
    if (index < 0) this.rows.push(row);
    else this.rows[index] = row;
    return row;
  }
  async find(options?: { where?: Partial<T> }) {
    return this.rows
      .filter(
        (x) =>
          !x.deletedAt &&
          Object.entries(options?.where ?? {}).every(
            ([k, v]) => x[k as keyof T] === v,
          ),
      )
      .sort((a, b) => a.order - b.order);
  }
  async findOne(options: { where: Partial<T>; withDeleted?: boolean }) {
    return (
      this.rows.find(
        (x) =>
          (options.withDeleted || !x.deletedAt) &&
          Object.entries(options.where).every(
            ([k, v]) => x[k as keyof T] === v,
          ),
      ) ?? null
    );
  }
  async count(options?: { where?: Partial<T> }) {
    return (await this.find(options)).length;
  }
  createQueryBuilder() {
    const builder = {
      select: () => builder,
      getRawOne: async () => ({
        maximum: Math.max(0, ...(await this.find()).map((row) => row.order)),
      }),
    };
    return builder;
  }
}
const actor = {
  id: '00000000-0000-4000-8000-000000000001',
  fullName: 'Admin',
} as AdminEntity;
function setup() {
  let failCommit = false;
  const partners = new FakeRepo<PartnerEntity>(),
    categories = new FakeRepo<TechnologyCategoryEntity>();
  const activity = { record: jest.fn(() => Promise.resolve()) };
  const media = {
    prepare: jest.fn(() =>
      Promise.resolve({ data: Buffer.from('logo'), ext: '.png' }),
    ),
    write: jest.fn(() => Promise.resolve('/uploads/settings/new.png')),
    remove: jest.fn(() => Promise.resolve()),
  };
  const manager = {
    query: (sql: string) =>
      Promise.resolve(
        sql.startsWith('SELECT') ? [{ id: 1 }] : { affectedRows: 1 },
      ),
    getRepository: (entity: unknown) =>
      entity === PartnerEntity ? partners : categories,
  };
  let queue = Promise.resolve();
  const transaction = <T>(
    fn: (m: typeof manager) => Promise<T>,
  ): Promise<T> => {
    const result = queue.then(async () => {
      const p = structuredClone(partners.rows),
        c = structuredClone(categories.rows);
      try {
        const value = await fn(manager);
        if (failCommit) {
          failCommit = false;
          throw new Error('commit failed');
        }
        return value;
      } catch (e) {
        partners.rows = p;
        categories.rows = c;
        throw e;
      }
    });
    queue = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  };
  Object.assign(partners, { manager: { transaction } });
  return {
    partners,
    categories,
    activity,
    media,
    failCommit: () => {
      failCommit = true;
    },
    service: new PartnersTechnologiesService(
      partners as unknown as Repository<PartnerEntity>,
      categories as unknown as Repository<TechnologyCategoryEntity>,
      activity as unknown as ActivityLogService,
      media as unknown as PartnersMediaService,
    ),
  };
}
const dto = (order: number, showInHero = false) => ({
  name: { en: `Partner ${order}`, ar: 'شريك' },
  sector: { en: 'Water', ar: 'مياه' },
  description: { en: 'Description', ar: 'وصف' },
  relationshipType: 'Technology partner' as const,
  order,
  showInHero,
});
const file = {} as Express.Multer.File;
describe('Partners and technologies', () => {
  it('creates, lists, retains and replaces a real stored PNG with generic MIME', async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'waptco-partner-service-'));
    const x = setup();
    const media = new PartnersMediaService(new SettingsMediaService({ get: () => root } as unknown as ConfigService));
    const service = new PartnersTechnologiesService(x.partners as unknown as Repository<PartnerEntity>, x.categories as unknown as Repository<TechnologyCategoryEntity>, x.activity as unknown as ActivityLogService, media);
    const bytes = await sharp({ create: { width: 400, height: 10, channels: 4, background: { r: 1, g: 2, b: 3, alpha: 0 } } }).png().toBuffer();
    const logo = { buffer: bytes, size: bytes.length, originalname: 'logo.png', mimetype: 'application/octet-stream' } as Express.Multer.File;
    let stored: string | undefined;
    try {
      const created = await service.savePartner(dto(1), logo, actor);
      stored = created.logo;
      expect((await service.list({})).data[0].logo).toBe(stored);
      expect(await fs.readFile(path.join(root, 'settings', path.basename(stored)))).not.toHaveLength(0);
      const unchanged = await service.savePartner(dto(1), undefined, actor, created.id);
      expect(unchanged.logo).toBe(stored);
      const webp = await sharp(bytes).webp().toBuffer();
      const replacement = { buffer: webp, size: webp.length, originalname: 'new.webp', mimetype: 'image/webp' } as Express.Multer.File;
      const replaced = await service.savePartner(dto(1), replacement, actor, created.id);
      expect(replaced.logo).not.toBe(stored);
      expect(replaced.logo.endsWith('.webp')).toBe(true);
      await expect(fs.stat(path.join(root, 'settings', path.basename(stored)))).rejects.toMatchObject({ code: 'ENOENT' });
      stored = replaced.logo;
      await expect(service.savePartner(dto(1), logo, actor)).rejects.toMatchObject({ status: 409 });
      expect(x.partners.rows).toHaveLength(1);
    } finally {
      if (stored) await media.remove(stored);
      await fs.rmdir(path.join(root, 'settings')).catch(() => undefined);
      await fs.rmdir(root);
    }
  });
  it('validates translations, URL and required logo', async () => {
    const x = setup();
    await expect(
      x.service.savePartner(
        { ...dto(1), name: { en: 'A', ar: '' } },
        file,
        actor,
      ),
    ).rejects.toMatchObject({
      fields: { 'name.ar': ['Arabic text is required.'] },
    });
    await expect(
      x.service.savePartner(
        { ...dto(1), externalLink: 'http://example.com' },
        file,
        actor,
      ),
    ).rejects.toMatchObject({ fields: { externalLink: expect.any(Array) } });
    await expect(
      x.service.savePartner(dto(1), undefined, actor),
    ).rejects.toMatchObject({ fields: { logo: ['errors.partner.logo_required'] } });
  });
  it('accepts Authorised partner in create, edit, list filters and public labels', async () => {
    const input: PartnerInputDto = {
      ...dto(1),
      relationshipType: 'Authorised partner',
    };
    const writeDto = plainToInstance(PartnerInputDto, input);
    const queryDto = plainToInstance(PartnerQueryDto, {
      relationshipType: 'Authorised partner',
    });
    expect(validateSync(writeDto)).toHaveLength(0);
    expect(validateSync(queryDto)).toHaveLength(0);

    const x = setup();
    const created = await x.service.savePartner(input, file, actor);
    expect(created.relationshipType).toBe('Authorised partner');
    const edited = await x.service.savePartner(
      {
        ...input,
        description: { en: 'Updated profile', ar: 'نبذة محدثة' },
      },
      undefined,
      actor,
      created.id,
    );
    expect(edited.relationshipType).toBe('Authorised partner');
    expect(
      (await x.service.publicDirectory()).partners.find(
        (partner) => partner.id === created.id,
      )?.relationship,
    ).toEqual({ en: 'Authorised partner', ar: 'شريك معتمد' });
  });
  it('retains the created logo when a partner is edited without a replacement', async () => {
    const x = setup();
    const created = await x.service.savePartner(dto(1), file, actor);
    const edited = await x.service.savePartner(
      { ...dto(1), description: { en: 'Updated profile', ar: 'نبذة محدثة' } },
      undefined,
      actor,
      created.id,
    );

    expect(edited.logo).toBe(created.logo);
    expect(x.media.write).toHaveBeenCalledTimes(1);
  });
  it('enforces order and hero limit including hidden records and serializes competing saves', async () => {
    const x = setup();
    const first = await x.service.savePartner(dto(1, true), file, actor);
    await x.service.savePartner(
      { ...dto(2, true), published: false },
      file,
      actor,
    );
    await x.service.savePartner(dto(3, true), file, actor);
    await expect(
      x.service.savePartner(dto(1), file, actor),
    ).rejects.toMatchObject({
      fields: {
        order: [
          'Order 1 is already used by “Partner 1”. Choose another number.',
        ],
      },
    });
    await expect(
      x.service.savePartner(dto(4, true), file, actor),
    ).rejects.toMatchObject({ fields: { showInHero: expect.any(Array) } });
    await x.service.savePartner(dto(1, true), undefined, actor, first.id);
    await x.service.savePartner(dto(1, false), undefined, actor, first.id);
    const results = await Promise.allSettled([
      x.service.savePartner(dto(4, true), file, actor),
      x.service.savePartner(dto(5, true), file, actor),
    ]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
  });
  it('hides unpublished and deleted partners, restores safely, and counts missing fields', async () => {
    const x = setup();
    const p = await x.service.savePartner(dto(1, true), file, actor);
    await x.service.saveCategory({
      name: { en: 'Category', ar: 'فئة' },
      order: 1,
    });
    await x.service.savePartner(
      { ...dto(1, true), published: false },
      undefined,
      actor,
      p.id,
    );
    expect((await x.service.publicDirectory()).hero).toEqual([]);
    await expect(x.service.publicProfile(p.id)).rejects.toBeDefined();
    await x.service.deletePartner(p.id, actor);
    expect(x.activity.record).toHaveBeenLastCalledWith(
      expect.objectContaining({ type: 'item_deleted', itemType: 'partner' }),
      expect.anything(),
    );
    await x.service.savePartner(dto(1), file, actor);
    expect(await x.service.restorePartner(p.id, actor)).toMatchObject({
      order: 2,
      adjustments: [
        'Its order number was taken, so it moved to the end (Order 2).',
      ],
    });
    expect(await x.service.dashboard()).toEqual({
      publishedPartners: 1,
      technologyCategories: 1,
      missingArabic: 0,
    });
  });
  it('rolls back publication on activity failure', async () => {
    const x = setup();
    x.activity.record.mockRejectedValueOnce(new Error('log failed'));
    await expect(x.service.savePartner(dto(1), file, actor)).rejects.toThrow(
      'log failed',
    );
    expect(x.partners.rows).toHaveLength(0);
    expect(x.media.remove).toHaveBeenCalledWith('/uploads/settings/new.png');
  });
  it('does not write before validation or draft commit and retains the old logo on storage failure', async () => {
    const x = setup();
    await expect(
      x.service.savePartner(
        { ...dto(1), name: { en: '', ar: '' } },
        file,
        actor,
      ),
    ).rejects.toThrow();
    expect(x.media.write).not.toHaveBeenCalled();
    x.failCommit();
    await expect(x.service.savePartner(dto(1), file, actor)).rejects.toThrow(
      'commit failed',
    );
    expect(x.media.write).not.toHaveBeenCalled();
    const partner = await x.service.savePartner(dto(1), file, actor);
    const old = partner.logo;
    x.media.write.mockRejectedValueOnce(new Error('disk full'));
    await expect(
      x.service.savePartner(dto(1), file, actor, partner.id),
    ).rejects.toThrow('Image storage failed');
    expect(x.partners.rows[0].logo).toBe(old);
    expect(x.media.remove).not.toHaveBeenCalledWith(old);
    x.media.write.mockResolvedValueOnce('/uploads/settings/replacement.png');
    const result = await x.service.savePartner(dto(1), file, actor, partner.id);
    expect(result.logo).toBe('/uploads/settings/replacement.png');
    expect(x.media.remove).toHaveBeenCalledWith(old);
  });
  it('reconciles the new logo if the publication commit fails', async () => {
    const x = setup();
    const partner = await x.service.savePartner(dto(1), file, actor);
    const old = partner.logo;
    const next = '/uploads/settings/replacement.png';
    x.media.write.mockImplementationOnce(() => {
      x.failCommit();
      return Promise.resolve(next);
    });
    await expect(
      x.service.savePartner(dto(1), file, actor, partner.id),
    ).rejects.toThrow('commit failed');
    expect(x.partners.rows[0].logo).toBe(old);
    expect(x.media.remove).toHaveBeenCalledWith(next);
    expect(x.media.remove).not.toHaveBeenCalledWith(old);
  });
  it('restores retained data, rejects hero conflicts, and restores categories independently', async () => {
    const x = setup();
    const p = await x.service.savePartner(
      { ...dto(1, true), published: false },
      file,
      actor,
    );
    const category = await x.service.saveCategory({
      name: { en: 'Filter', ar: 'فلتر' },
      order: 1,
    });
    await x.service.deletePartner(p.id, actor);
    await x.service.deleteCategory(category.id);
    await x.service.savePartner(dto(2, true), file, actor);
    await x.service.savePartner(dto(3, true), file, actor);
    await x.service.savePartner(dto(4, true), file, actor);
    expect(await x.service.restorePartner(p.id, actor)).toMatchObject({
      logo: p.logo,
      published: false,
      showInHero: false,
      adjustments: [
        '“Show in the Partners page hero” was turned off because 3 items already use it.',
      ],
    });
    expect(await x.service.restoreCategory(category.id, actor)).toMatchObject({
      name: category.name,
      order: 1,
    });
    x.partners.rows.find((row) => row.id === p.id)!.sourceNote = {
      en: 'Legacy',
      ar: '',
    };
    x.categories.rows[0].description = { en: 'Legacy', ar: '' };
    expect((await x.service.dashboard()).missingArabic).toBe(2);
  });
});
