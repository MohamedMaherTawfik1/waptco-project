jest.mock('@nestjs/typeorm', () => ({
  InjectRepository: () => () => undefined,
}));
import { BadRequestException } from '@nestjs/common';
import { Repository } from 'typeorm';
import {
  ActivityLogService,
  describeActivity,
  RETENTION_MS,
  saudiDayStart,
} from './activity-log.service';
import {
  ActivityLogEntity,
  ActivityType,
} from './entities/activity-log.entity';

const now = new Date('2026-11-16T12:00:00.000Z');
const adminA = '00000000-0000-4000-8000-000000000001';
const adminB = '00000000-0000-4000-8000-000000000002';
function row(
  id: string,
  time: string,
  adminId = adminA,
  adminName = 'First',
): ActivityLogEntity {
  return {
    id,
    occurredAt: new Date(time),
    adminId,
    adminName,
    type: 'content_updated',
    itemName: 'About',
    itemId: null,
    itemType: null,
    enquiryReference: null,
    enquiryStatus: null,
  };
}
function setup(initial: ActivityLogEntity[]) {
  const rows = [...initial];
  const clauses: string[] = [];
  const repository = {
    create: jest.fn((value: Partial<ActivityLogEntity>) => value),
    save: jest.fn((value: ActivityLogEntity) => Promise.resolve(value)),
    delete: jest.fn((where: { occurredAt: { value: Date } }) => {
      const count = rows.filter(
        (r) => r.occurredAt <= where.occurredAt.value,
      ).length;
      for (let i = rows.length - 1; i >= 0; i--)
        if (rows[i].occurredAt <= where.occurredAt.value) rows.splice(i, 1);
      return Promise.resolve({ affected: count });
    }),
    createQueryBuilder: jest.fn(() => {
      let cutoff: Date,
        upper: Date,
        from: Date | undefined,
        to: Date | undefined,
        adminId: string | undefined,
        limit: number | undefined,
        unique = false;
      interface FakeQuery {
        where: (_sql: string, args: { cutoff: Date }) => FakeQuery;
        andWhere: (
          _sql: string,
          args?: { now?: Date; from?: Date; to?: Date; adminId?: string },
        ) => FakeQuery;
        orderBy: () => FakeQuery;
        addOrderBy: () => FakeQuery;
        select: () => FakeQuery;
        take: (n: number) => FakeQuery;
        getMany: () => Promise<ActivityLogEntity[]>;
        getCount: () => Promise<number>;
        getManyAndCount: () => Promise<[ActivityLogEntity[], number]>;
      }
      const result = () => {
        let selected = rows
          .filter(
            (r) =>
              r.occurredAt > cutoff &&
              r.occurredAt <= upper &&
              (!adminId || r.adminId === adminId) &&
              (!from || r.occurredAt >= from) &&
              (!to || r.occurredAt < to),
          )
          .sort(
            (a, b) =>
              b.occurredAt.getTime() - a.occurredAt.getTime() ||
              b.id.localeCompare(a.id),
          );
        if (unique) {
          const seen = new Set<string>();
          selected = selected.filter((r) => {
            if (seen.has(r.adminId)) return false;
            seen.add(r.adminId);
            return true;
          });
        }
        return selected;
      };
      const qb: FakeQuery = {
        where: (_sql, args) => {
          cutoff = args.cutoff;
          return qb;
        },
        andWhere: (sql, args) => {
          clauses.push(sql);
          if (args?.now) upper = args.now;
          if (args?.from) from = args.from;
          if (args?.to) to = args.to;
          if (args?.adminId) adminId = args.adminId;
          if (sql.includes('NOT EXISTS')) unique = true;
          return qb;
        },
        orderBy: () => qb,
        addOrderBy: () => qb,
        select: () => qb,
        take: (n) => {
          limit = n;
          return qb;
        },
        getMany: () => Promise.resolve(result().slice(0, limit)),
        getCount: () => Promise.resolve(result().length),
        getManyAndCount: () => Promise.resolve([result(), result().length]),
      };
      return qb;
    }),
  };
  return {
    repository,
    clauses,
    service: new ActivityLogService(
      repository as unknown as Repository<ActivityLogEntity>,
    ),
  };
}

describe('ActivityLogService', () => {
  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(now);
  });
  afterEach(() => jest.useRealTimers());

  it('sorts newest first, uses id to break ties, and limits recent to five', async () => {
    const input = Array.from({ length: 7 }, (_, i) =>
      row(String(i), `2026-11-16T0${i}:00:00.000Z`),
    );
    input.push(row('z', '2026-11-16T06:00:00.000Z'));
    const { service } = setup(input);
    expect((await service.recent()).map((r) => r.id)).toEqual([
      'z',
      '6',
      '5',
      '4',
      '3',
    ]);
  });

  it('filters inclusive Saudi calendar days and preserves unfiltered totals and admin snapshots', async () => {
    const { service, clauses } = setup([
      row('before', '2026-11-13T20:59:59.999Z'),
      row('start', '2026-11-13T21:00:00.000Z', adminB, 'Disabled admin'),
      row('end', '2026-11-14T20:59:59.999Z', adminB, 'Disabled admin'),
      row('after', '2026-11-14T21:00:00.000Z'),
    ]);
    const result = await service.list({
      from: '2026-11-14',
      to: '2026-11-14',
      adminId: adminB,
    });
    expect(result.data.map((r) => r.id)).toEqual(['end', 'start']);
    expect(result.displayed).toBe(2);
    expect(result.total).toBe(4);
    expect(result.admins).toContainEqual({
      id: adminB,
      name: 'Disabled admin',
    });
    expect(clauses).toEqual(
      expect.arrayContaining([
        'activity.adminId = :adminId',
        'activity.occurredAt >= :from',
        'activity.occurredAt < :to',
      ]),
    );
  });

  it('rejects invalid, reversed, and out-of-range filters', async () => {
    const { service } = setup([]);
    for (const query of [
      { from: '2026-02-30' },
      { from: '2026-11-16', to: '2026-11-15' },
      { to: '2026-10-16' },
      { adminId: 'bad' },
    ]) {
      await expect(service.list(query)).rejects.toBeInstanceOf(
        BadRequestException,
      );
    }
    expect(saudiDayStart('2026-11-16').toISOString()).toBe(
      '2026-11-15T21:00:00.000Z',
    );
  });

  it('excludes and physically deletes at the exact 30-day cutoff', async () => {
    const cutoff = now.getTime() - RETENTION_MS;
    const { service } = setup([
      row('old', new Date(cutoff - 1).toISOString()),
      row('boundary', new Date(cutoff).toISOString()),
      row('new', new Date(cutoff + 1).toISOString()),
    ]);
    expect((await service.list()).data.map((r) => r.id)).toEqual(['new']);
    expect(await service.deleteExpired(now)).toBe(2);
    expect(await service.deleteExpired(now)).toBe(0);
    expect((await service.list()).total).toBe(1);
  });

  it('runs cleanup at startup and hourly and stops on module shutdown', async () => {
    const { service, repository } = setup([]);
    service.onModuleInit();
    await jest.advanceTimersByTimeAsync(0);
    expect(repository.delete).toHaveBeenCalledTimes(1);
    await jest.advanceTimersByTimeAsync(60 * 60 * 1000);
    expect(repository.delete).toHaveBeenCalledTimes(2);
    service.onModuleDestroy();
    await jest.advanceTimersByTimeAsync(60 * 60 * 1000);
    expect(repository.delete).toHaveBeenCalledTimes(2);
  });

  it('records snapshot data and formats every supported activity', async () => {
    const { service } = setup([]);
    const saved = await service.record({
      type: 'enquiry_status_changed_manual',
      adminId: adminA,
      adminName: 'Editor',
      enquiryReference: 'E-42',
      enquiryStatus: 'Reviewed',
    });
    expect(describeActivity(saved)).toBe('Marked enquiry E-42 as Reviewed');
    expect(describeActivity({ ...saved, type: 'enquiry_deleted' })).toBe(
      'Deleted enquiry E-42',
    );
    await expect(
      service.record({
        type: 'enquiry_status_changed_manual',
        adminId: adminA,
        adminName: 'Editor',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    const cases: [ActivityType, string][] = [
      ['content_updated', 'Updated About'],
      ['partner_added', 'Added partner “About”'],
      ['resource_added', 'Added file “About”'],
      ['partner_updated', 'Updated partner “About”'],
      ['resource_updated', 'Updated file “About”'],
      ['item_deleted', 'Deleted page “About”'],
      ['item_restored', 'Restored “About”'],
      ['item_permanently_deleted', 'Permanently deleted “About”'],
      ['catalogue_row_added', 'Added a Chemical Catalogue row'],
      ['catalogue_updated', 'Updated Chemical Catalogue'],
      ['seo_updated', 'Updated SEO for About'],
      ['admin_added', 'Added admin “About”'],
      ['admin_updated', 'Updated admin “About”'],
      ['admin_deleted', 'Deleted admin “About”'],
    ];
    for (const [type, expected] of cases)
      expect(
        describeActivity({
          ...row('1', now.toISOString()),
          type,
          itemType: 'page',
        }),
      ).toBe(expected);
  });
});
