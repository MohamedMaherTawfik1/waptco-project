/* eslint-disable @typescript-eslint/require-await */
jest.mock('@nestjs/typeorm', () => ({
  InjectRepository: () => () => undefined,
}));
import { randomUUID } from 'crypto';
import { Repository } from 'typeorm';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { AdminEntity } from '../admins/entities/admin.entity';
import { ChemicalCatalogueInputDto } from './dto/chemical-catalogue-input.dto';
import { ChemicalCatalogueRowEntity } from './entities/chemical-catalogue-row.entity';
import { ChemicalCatalogueStateEntity } from './entities/chemical-catalogue-state.entity';
import {
  ChemicalCatalogueService,
  updatedView,
} from './chemical-catalogue.service';
const actor = {
  id: '11111111-1111-4111-8111-111111111111',
  fullName: 'Admin',
} as AdminEntity;
const input = (order: number): ChemicalCatalogueInputDto => ({
  category: { en: `Category ${order}`, ar: 'فئة' },
  families: [
    { en: 'First', ar: 'أول' },
    { en: 'Second', ar: 'ثاني' },
  ],
  availability: 'In stock',
  order,
});
function setup() {
  const rows: ChemicalCatalogueRowEntity[] = [];
  const state = { id: 1, updatedAt: null as Date | null };
  const repo = {
    create: () =>
      ({ id: randomUUID(), deletedAt: null }) as ChemicalCatalogueRowEntity,
    save: async (item: ChemicalCatalogueRowEntity) => {
      const i = rows.findIndex((r) => r.id === item.id);
      if (i < 0) rows.push(item);
      else rows[i] = item;
      return item;
    },
    find: async () =>
      rows.filter((row) => !row.deletedAt).sort((a, b) => a.order - b.order),
    findOne: async (opts: {
      where: { id?: string; order?: number };
      withDeleted?: boolean;
    }) =>
      rows.find(
        (row) =>
          (opts.withDeleted || !row.deletedAt) &&
          (opts.where.id === undefined || opts.where.id === row.id) &&
          (opts.where.order === undefined || opts.where.order === row.order),
      ) ?? null,
    createQueryBuilder: () => {
      const builder = {
        select: () => builder,
        getRawOne: async () => ({
          maximum: Math.max(
            0,
            ...rows.filter((row) => !row.deletedAt).map((row) => row.order),
          ),
        }),
      };
      return builder;
    },
  };
  const stateRepo = {
    findOne: async () => ({ ...state }),
    update: async (_id: unknown, value: { updatedAt: Date }) => {
      state.updatedAt = value.updatedAt;
    },
  };
  const activity = { record: jest.fn(() => Promise.resolve()) };
  const manager = {
    query: async () => [{ id: 1 }],
    getRepository: (entity: unknown) =>
      entity === ChemicalCatalogueRowEntity ? repo : stateRepo,
  };
  let queue = Promise.resolve();
  const transaction = <T>(fn: (m: typeof manager) => Promise<T>) => {
    const run = queue.then(async () => {
      const backup = structuredClone(rows),
        time = state.updatedAt;
      try {
        return await fn(manager);
      } catch (error) {
        rows.splice(0, rows.length, ...backup);
        state.updatedAt = time;
        throw error;
      }
    });
    queue = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  };
  Object.assign(repo, { manager: { transaction } });
  return {
    rows,
    state,
    activity,
    service: new ChemicalCatalogueService(
      repo as unknown as Repository<ChemicalCatalogueRowEntity>,
      stateRepo as unknown as Repository<ChemicalCatalogueStateEntity>,
      activity as unknown as ActivityLogService,
    ),
  };
}
describe('Chemical catalogue', () => {
  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date('2026-10-31T20:59:00Z'));
  });
  afterEach(() => jest.useRealTimers());
  it('returns Riyadh Gregorian month across the month boundary', () => {
    expect(updatedView(null)).toEqual({ updatedAt: null, updatedMonth: null });
    expect(updatedView(new Date('2026-10-31T20:59:59Z')).updatedMonth).toEqual({
      en: 'Oct 2026',
      ar: 'أكتوبر 2026',
    });
    expect(updatedView(new Date('2026-10-31T21:00:00Z')).updatedMonth).toEqual({
      en: 'Nov 2026',
      ar: 'نوفمبر 2026',
    });
  });
  it('validates both languages, family positions and availability', async () => {
    const x = setup();
    await expect(
      x.service.save(
        {
          ...input(1),
          category: { en: 'C', ar: '' },
          families: [
            { en: '', ar: '' },
            { en: 'A', ar: '' },
          ],
        },
        actor,
      ),
    ).rejects.toMatchObject({
      fields: {
        'category.ar': ['Arabic text is required.'],
        'families.0.en': ['Fill in or remove empty rows.'],
        'families.1.ar': ['Arabic text is required for every item.'],
      },
    });
    await expect(
      x.service.save({ ...input(1), families: [] }, actor),
    ).rejects.toMatchObject({ fields: { families: ['Add at least 1 item.'] } });
    expect(x.state.updatedAt).toBeNull();
  });
  it('sorts rows, preserves family order and serializes duplicate orders', async () => {
    const x = setup();
    await x.service.save(input(2), actor);
    const first = await x.service.save(input(1), actor);
    const list = await x.service.list();
    expect(list.data.map((row) => row.order)).toEqual([1, 2]);
    expect(list.data[0].families.map((f) => f.en)).toEqual(['First', 'Second']);
    expect(list.data[0].availability).toEqual({
      code: 'In stock',
      en: 'In stock',
      ar: 'متوفر',
    });
    await x.service.save(input(1), actor, first.id);
    const attempts = await Promise.allSettled([
      x.service.save(input(3), actor),
      x.service.save(input(3), actor),
    ]);
    expect(attempts.map((a) => a.status)).toEqual(['fulfilled', 'rejected']);
    await expect(x.service.save(input(2), actor)).rejects.toMatchObject({
      fields: {
        order: [
          'Order 2 is already used by “Category 2”. Choose another number.',
        ],
      },
    });
  });
  it('updates the independent date only on successful writes and retains it after last deletion and restore', async () => {
    const x = setup();
    const row = await x.service.save(input(1), actor);
    expect((await x.service.list()).meta.updatedMonth).toEqual({
      en: 'Oct 2026',
      ar: 'أكتوبر 2026',
    });
    jest.setSystemTime(new Date('2026-10-31T21:01:00Z'));
    // Unchanged save (no-op) preserves previous updatedMonth
    await x.service.save(input(1), actor, row.id);
    expect((await x.service.list()).meta.updatedMonth).toEqual({
      en: 'Oct 2026',
      ar: 'أكتوبر 2026',
    });
    // Real content change updates updatedMonth to KSA month (Nov 2026)
    await x.service.save(
      { ...input(1), category: { en: 'Category 1 Updated', ar: 'فئة 1 محدثة' } },
      actor,
      row.id,
    );
    expect((await x.service.list()).meta.updatedMonth).toEqual({
      en: 'Nov 2026',
      ar: 'نوفمبر 2026',
    });
    jest.advanceTimersByTime(1000);
    await x.service.remove(row.id, actor);
    const deletedAt = x.state.updatedAt!.toISOString();
    expect((await x.service.list()).data).toEqual([]);
    expect(x.activity.record).toHaveBeenLastCalledWith(
      expect.objectContaining({
        type: 'item_deleted',
        itemType: 'catalogue row',
      }),
      expect.anything(),
    );
    jest.advanceTimersByTime(1000);
    await x.service.restore(row.id, actor);
    expect(x.state.updatedAt!.toISOString()).not.toBe(deletedAt);
    expect(x.activity.record).toHaveBeenLastCalledWith(
      expect.objectContaining({ type: 'item_restored', itemId: row.id }),
      expect.anything(),
    );
  });
  it('moves a restored row to the end without changing the catalogue date', async () => {
    const x = setup();
    const old = await x.service.save(input(1), actor);
    await x.service.remove(old.id, actor);
    await x.service.save(input(1), actor);
    const before = x.state.updatedAt;
    const restored = await x.service.restore(old.id, actor);
    expect(restored).toMatchObject({
      order: 2,
      adjustments: [
        'Its order number was taken, so it moved to the end (Order 2).',
      ],
    });
    expect(x.state.updatedAt).toEqual(before);
  });
  it('rejects a restore at the retention boundary without refreshing Updated', async () => {
    const x = setup();
    const row = await x.service.save(input(1), actor);
    await x.service.remove(row.id, actor);
    const before = x.state.updatedAt;
    jest.advanceTimersByTime(30 * 86400000);
    await expect(x.service.restore(row.id, actor)).rejects.toBeDefined();
    expect(x.state.updatedAt).toEqual(before);
    expect(x.rows[0].deletedAt).not.toBeNull();
  });
  it('rolls back date and rows if activity logging fails and counts missing legacy text', async () => {
    const x = setup();
    const row = await x.service.save(input(1), actor);
    const before = x.state.updatedAt;
    jest.advanceTimersByTime(1000);
    x.activity.record.mockRejectedValueOnce(new Error('audit failure'));
    await expect(x.service.save(input(2), actor)).rejects.toThrow(
      'audit failure',
    );
    expect(x.rows).toHaveLength(1);
    expect(x.state.updatedAt).toEqual(before);
    x.rows[0].category.ar = '';
    x.rows[0].families[1].ar = '';
    expect((await x.service.get(row.id)).missingArabic).toBe(2);
    expect(await x.service.dashboard()).toEqual({ missingArabic: 2 });
    await x.service.remove(row.id, actor);
    expect(await x.service.dashboard()).toEqual({ missingArabic: 0 });
  });
});
