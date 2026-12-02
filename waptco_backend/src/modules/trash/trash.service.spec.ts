/* eslint-disable @typescript-eslint/require-await */
jest.mock('@nestjs/typeorm', () => ({
  InjectRepository: () => () => undefined,
}));
jest.mock('@nestjs/config', () => ({ ConfigService: class {} }));
import { Repository } from 'typeorm';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { AdminEntity } from '../admins/entities/admin.entity';
import { EnquiriesService } from '../enquiries/enquiries.service';
import { EnquiryEntity } from '../enquiries/entities/enquiry.entity';
import { PartnersTechnologiesService } from '../partners-technologies/partners-technologies.service';
import { PartnersMediaService } from '../partners-technologies/partners-media.service';
import { PartnerEntity } from '../partners-technologies/entities/partner.entity';
import { TechnologyCategoryEntity } from '../partners-technologies/entities/technology-category.entity';
import { ResourcesService } from '../resources/resources.service';
import { ResourceEntity } from '../resources/entities/resource.entity';
import { ResourceCategoryEntity } from '../resources/entities/resource-category.entity';
import { ResourceStorageService } from '../resources/resource-storage.service';
import { TrashService } from './trash.service';
import { ChemicalCatalogueRowEntity } from '../chemical-catalogue/entities/chemical-catalogue-row.entity';
import { ChemicalCatalogueService } from '../chemical-catalogue/chemical-catalogue.service';
import { AdminsService } from '../admins/admins.service';
const id = '11111111-1111-4111-8111-111111111111';
const actor = {
  id: '22222222-2222-4222-8222-222222222222',
  fullName: 'Editor',
} as AdminEntity;
function setup() {
  const partner = {
    id,
    name: { en: 'Water', ar: 'مياه' },
    logo: '/uploads/settings/11111111-1111-4111-8111-111111111111.png',
    deletedAt: new Date('2026-11-17T09:20:00Z'),
  } as PartnerEntity;
  const enq = {
    id: 1,
    fullName: 'Ahmed',
    organisation: 'Firm',
    deletedAt: new Date('2026-11-16T12:00:00Z'),
  } as EnquiryEntity;
  const resource = {
    id: '33333333-3333-4333-8333-333333333333',
    title: { en: 'Overview', ar: '' },
    deletedAt: new Date('2026-11-18T00:00:00Z'),
    fileEn: {
      key: '11111111-1111-4111-8111-111111111111.pdf',
      name: 'test.pdf',
      size: 10,
    },
    fileAr: null,
  } as ResourceEntity;
  const rows = {
    partner: [partner],
    enquiry: [enq],
    resource: [resource],
    category: [] as ResourceCategoryEntity[],
    tech: [] as TechnologyCategoryEntity[],
    catalogue: [] as ChemicalCatalogueRowEntity[],
    admins: [] as AdminEntity[],
  };
  const fake = <T extends { id: string | number }>(array: T[]) => ({
    find: async () => array.slice(),
    findOne: async ({ where }: { where: { id: string } }) =>
      array.find((x) => x.id === where.id) ?? null,
    delete: async (key: string | number) => {
      const i = array.findIndex((x) => x.id === key);
      if (i >= 0) array.splice(i, 1);
    },
    count: async () => array.length,
  });
  const p = fake(rows.partner),
    e = fake(rows.enquiry),
    r = fake(rows.resource),
    c = fake(rows.category),
    t = fake(rows.tech),
    catalogueRepo = fake(rows.catalogue),
    adminsRepo = fake(rows.admins);
  const pending: Array<{
    id: string;
    storage_type: string;
    file_data: string;
  }> = [];
  const queries: string[] = [];
  const activity = { record: jest.fn(() => Promise.resolve()) };
  const media = { remove: jest.fn(() => Promise.resolve()) },
    storage = { remove: jest.fn(() => Promise.resolve()) };
  const manager = {
    getRepository: (entity: unknown) =>
      entity === PartnerEntity
        ? p
        : entity === ResourceEntity
          ? r
          : entity === ResourceCategoryEntity
            ? c
            : entity === ChemicalCatalogueRowEntity
              ? catalogueRepo
              : entity === AdminEntity
                ? adminsRepo
                : entity === TechnologyCategoryEntity
                  ? t
                  : e,
    query: async (sql: string, args?: unknown[]) => {
      queries.push(sql);
      if (sql.startsWith('INSERT')) {
        pending.push({
          id: args![0] as string,
          storage_type: args![1] as string,
          file_data: args![2] as string,
        });
        return [];
      }
      if (sql.startsWith('SELECT id, storage_type'))
        return pending.filter((row) => row.id === args![0]);
      if (sql.startsWith('SELECT id FROM trash_file_cleanup'))
        return pending.map((row) => ({ id: row.id }));
      if (sql.startsWith('DELETE FROM trash_file_cleanup')) {
        const index = pending.findIndex((row) => row.id === args![0]);
        if (index >= 0) pending.splice(index, 1);
        return [];
      }
      return [{ id: 1 }];
    },
  };
  let queue = Promise.resolve();
  const transaction = <T>(
    fn: (m: typeof manager) => Promise<T>,
  ): Promise<T> => {
    const run = queue.then(async () => {
      const before = structuredClone(rows);
      const outbox = structuredClone(pending);
      try {
        return await fn(manager);
      } catch (error) {
        rows.partner.splice(0, rows.partner.length, ...before.partner);
        rows.resource.splice(0, rows.resource.length, ...before.resource);
        rows.category.splice(0, rows.category.length, ...before.category);
        rows.enquiry.splice(0, rows.enquiry.length, ...before.enquiry);
        rows.tech.splice(0, rows.tech.length, ...before.tech);
        rows.catalogue.splice(0, rows.catalogue.length, ...before.catalogue);
        rows.admins.splice(0, rows.admins.length, ...before.admins);
        pending.splice(0, pending.length, ...outbox);
        throw error;
      }
    });
    queue = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  };
  Object.assign(e, { manager: { transaction, query: manager.query } });
  const enquiries = {
    restore: jest.fn(async () => ({ fullName: 'Ahmed', organisation: 'Firm' })),
  };
  const resources = {
    restoreResource: jest.fn(async () => ({
      title: { en: 'Overview' },
      adjustments: ['adjusted'],
    })),
  };
  const partners = {
    restorePartner: (key: string) =>
      transaction(async () => {
        const item = rows.partner.find(
          (row) => row.id === key && row.deletedAt,
        );
        if (!item) throw new Error('not found');
        item.deletedAt = null;
        return { name: item.name, adjustments: [] };
      }),
  };
  const catalogue = {
    restore: jest.fn(async () => ({
      category: { en: 'Chemicals' },
      adjustments: ['order fixed'],
    })),
  };
  const adminsService = {
    restore: jest.fn(async () => ({
      fullName: 'Other',
      email: 'other@example.com',
      adjustments: [],
    })),
  };
  const service = new TrashService(
    e as unknown as Repository<EnquiryEntity>,
    r as unknown as Repository<ResourceEntity>,
    c as unknown as Repository<ResourceCategoryEntity>,
    p as unknown as Repository<PartnerEntity>,
    t as unknown as Repository<TechnologyCategoryEntity>,
    enquiries as unknown as EnquiriesService,
    resources as unknown as ResourcesService,
    partners as unknown as PartnersTechnologiesService,
    activity as unknown as ActivityLogService,
    storage as unknown as ResourceStorageService,
    media as unknown as PartnersMediaService,
    catalogueRepo as unknown as Repository<ChemicalCatalogueRowEntity>,
    catalogue as unknown as ChemicalCatalogueService,
    adminsRepo as unknown as Repository<AdminEntity>,
    adminsService as unknown as AdminsService,
  );
  return {
    service,
    rows,
    pending,
    activity,
    media,
    storage,
    enquiries,
    resources,
    catalogue,
    queries,
    adminsService,
  };
}
describe('Trash', () => {
  it('lists and restores deleted admins without exposing hashes and permanently deletes under the admin lock', async () => {
    const x = setup();
    x.rows.admins.push({
      id,
      fullName: 'Other',
      email: 'other@example.com',
      passwordHash: 'secret-hash',
      deletedAt: new Date('2026-11-17T00:00:00Z'),
    } as AdminEntity);
    const list = await x.service.list(
      { module: 'Admins' },
      new Date('2026-11-18T00:00:00Z'),
    );
    expect(list.data[0]).toMatchObject({
      type: 'admin',
      name: 'Other (other@example.com)',
    });
    expect(JSON.stringify(list)).not.toContain('secret-hash');
    expect(await x.service.restore('admin', id, actor)).toEqual({
      name: 'Other (other@example.com)',
      adjustments: [],
    });
    expect(x.adminsService.restore).toHaveBeenCalledWith(id, actor);
    await x.service.permanentlyDelete('admin', id, actor);
    expect(x.rows.admins).toHaveLength(0);
    expect(x.queries).toContain(
      'SELECT id FROM admin_mutation_lock WHERE id = 1 FOR UPDATE',
    );
    expect(x.activity.record).toHaveBeenLastCalledWith(
      expect.objectContaining({
        type: 'item_permanently_deleted',
        itemName: 'Other (other@example.com)',
      }),
      expect.anything(),
    );
  });
  it('lists and restores catalogue rows and permanently deletes them under the catalogue lock', async () => {
    const x = setup();
    const item = {
      id,
      category: { en: 'Chemicals', ar: 'كيماويات' },
      deletedAt: new Date('2026-11-17T00:00:00Z'),
    } as ChemicalCatalogueRowEntity;
    x.rows.catalogue.push(item);
    const list = await x.service.list(
      { module: 'Chemical Catalogue' },
      new Date('2026-11-18T00:00:00Z'),
    );
    expect(list.data[0]).toMatchObject({
      type: 'chemical-catalogue',
      name: 'Chemicals',
    });
    expect(await x.service.restore('chemical-catalogue', id, actor)).toEqual({
      name: 'Chemicals',
      adjustments: ['order fixed'],
    });
    expect(x.catalogue.restore).toHaveBeenCalledWith(id, actor);
    await x.service.permanentlyDelete('chemical-catalogue', id, actor);
    expect(x.rows.catalogue).toHaveLength(0);
    expect(x.queries).toContain(
      'SELECT id FROM chemical_catalogue_state WHERE id = 1 FOR UPDATE',
    );
    expect(
      x.queries.some((sql) => /UPDATE chemical_catalogue_state/i.test(sql)),
    ).toBe(false);
    expect(x.activity.record).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'item_permanently_deleted',
        itemName: 'Chemicals',
      }),
      expect.anything(),
    );
  });
  it('automatically removes expired catalogue rows without updating state or recording an actor', async () => {
    const x = setup();
    x.rows.catalogue.push({
      id,
      category: { en: 'Chemicals', ar: 'كيماويات' },
      deletedAt: new Date('2026-10-01T00:00:00Z'),
    } as ChemicalCatalogueRowEntity);
    await x.service.runCleanup(new Date('2026-11-01T00:00:00Z'));
    expect(x.rows.catalogue).toHaveLength(0);
    expect(x.queries).toContain(
      'SELECT id FROM chemical_catalogue_state WHERE id = 1 FOR UPDATE',
    );
    expect(
      x.queries.some((sql) => /UPDATE chemical_catalogue_state/i.test(sql)),
    ).toBe(false);
    expect(x.activity.record).not.toHaveBeenCalled();
  });
  it('sorts, filters and counts recoverable rows; filter options ignore the search', async () => {
    const x = setup();
    const list = await x.service.list(
      { q: 'overview' },
      new Date('2026-11-18T12:00:00Z'),
    );
    expect(list.meta).toEqual({
      displayed: 1,
      total: 3,
      modules: ['Enquiries', 'Partners & Technologies', 'Resources'],
    });
    expect(list.data[0].name).toBe('Overview');
    const all = await x.service.list({}, new Date('2026-11-18T12:00:00Z'));
    expect(all.data.map((item) => item.name)).toEqual([
      'Overview',
      'Water',
      'Ahmed — Firm',
    ]);
    const byModule = await x.service.list(
      { module: 'Enquiries' },
      new Date('2026-11-18T12:00:00Z'),
    );
    expect(byModule.meta).toMatchObject({ displayed: 1, total: 3 });
    expect(byModule.data.map((item) => item.name)).toEqual(['Ahmed — Firm']);
    expect(all.data[1].deletedAt).toBe('2026-11-17T09:20:00.000Z');
    expect(all.data[1].expiresAt).toBe('2026-12-17T09:20:00.000Z');
    expect(all.data[1].deletedAtRiyadh).toMatch(/17 Nov 2026.*12:20/);
    expect(all.data[1].expiresAtRiyadh).toMatch(/17 Dec 2026.*12:20/);
    const expired = await x.service.list({}, new Date('2026-12-17T09:20:00Z'));
    expect(expired.data.map((item) => item.name)).toEqual(['Overview']);
  });
  it('dispatches restoration to original services', async () => {
    const x = setup();
    expect(
      await x.service.restore('resource', x.rows.resource[0].id, actor),
    ).toEqual({ name: 'Overview', adjustments: ['adjusted'] });
    expect(x.resources.restoreResource).toHaveBeenCalledWith(
      x.rows.resource[0].id,
      actor,
    );
    expect(await x.service.restore('enquiry', 'E1', actor)).toEqual({
      name: 'Ahmed — Firm',
      adjustments: [],
    });
  });
  it('persists cleanup until storage succeeds and records manual removal', async () => {
    const x = setup();
    x.media.remove.mockRejectedValueOnce(new Error('unavailable'));
    await x.service.permanentlyDelete('partner', id, actor);
    expect(x.rows.partner).toHaveLength(0);
    expect(x.pending).toHaveLength(1);
    expect(x.activity.record).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'item_permanently_deleted',
        itemName: 'Water',
      }),
      expect.anything(),
    );
    await x.service.cleanFiles();
    expect(x.pending).toHaveLength(0);
    expect(x.media.remove).toHaveBeenCalledTimes(2);
  });
  it('rolls back deletion and cleanup task when the audit write fails', async () => {
    const x = setup();
    x.activity.record.mockRejectedValueOnce(new Error('audit failed'));
    await expect(
      x.service.permanentlyDelete('partner', id, actor),
    ).rejects.toThrow('audit failed');
    expect(x.rows.partner).toHaveLength(1);
    expect(x.pending).toHaveLength(0);
    expect(x.media.remove).not.toHaveBeenCalled();
  });
  it('removes resource files and rejects deletion of a restored item', async () => {
    const x = setup();
    await x.service.permanentlyDelete('resource', x.rows.resource[0].id, actor);
    expect(x.storage.remove).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'test.pdf' }),
    );
    x.rows.partner[0].deletedAt = null;
    await expect(
      x.service.permanentlyDelete('partner', id, actor),
    ).rejects.toBeDefined();
    expect(x.rows.partner).toHaveLength(1);
  });
  it('blocks permanent deletion of a category with retained resources', async () => {
    const x = setup();
    const category = {
      id: '44444444-4444-4444-8444-444444444444',
      name: { en: 'Category', ar: '' },
      deletedAt: new Date(),
    } as ResourceCategoryEntity;
    x.rows.category.push(category);
    await expect(
      x.service.permanentlyDelete('resource-category', category.id, actor),
    ).rejects.toThrow('associated resources');
    expect(x.rows.category).toHaveLength(1);
    expect(x.rows.resource).toHaveLength(1);
    expect(x.activity.record).not.toHaveBeenCalled();
  });
  it('rechecks expiry when automatic deletion runs', async () => {
    const x = setup();
    await expect(
      x.service.permanentlyDelete(
        'partner',
        id,
        undefined,
        true,
        new Date('2026-12-17T09:19:59Z'),
      ),
    ).rejects.toBeDefined();
    expect(x.rows.partner).toHaveLength(1);
    await x.service.permanentlyDelete(
      'partner',
      id,
      undefined,
      true,
      new Date('2026-12-17T09:20:00Z'),
    );
    expect(x.rows.partner).toHaveLength(0);
    expect(x.activity.record).not.toHaveBeenCalled();
  });
  it('serializes restoration against permanent deletion in either order', async () => {
    const x = setup();
    const first = await Promise.allSettled([
      x.service.restore('partner', id, actor),
      x.service.permanentlyDelete('partner', id, actor),
    ]);
    expect(first.map((result) => result.status)).toEqual([
      'fulfilled',
      'rejected',
    ]);
    expect(x.rows.partner[0].deletedAt).toBeNull();
    const y = setup();
    const second = await Promise.allSettled([
      y.service.permanentlyDelete('partner', id, actor),
      y.service.restore('partner', id, actor),
    ]);
    expect(second.map((result) => result.status)).toEqual([
      'fulfilled',
      'rejected',
    ]);
    expect(y.rows.partner).toHaveLength(0);
  });
});
