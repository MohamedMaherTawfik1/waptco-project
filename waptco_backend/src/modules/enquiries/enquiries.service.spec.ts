jest.mock('@nestjs/typeorm', () => ({
  InjectRepository: () => () => undefined,
}));
import {
  BadRequestException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Repository } from 'typeorm';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { AdminEntity } from '../admins/entities/admin.entity';
import { EnquiriesService, csvCell } from './enquiries.service';
import { EnquiryEntity } from './entities/enquiry.entity';
import { UnconfiguredEnquirySettings } from './enquiry-integrations';
const actor = {
  id: '00000000-0000-4000-8000-000000000001',
  fullName: 'Admin',
} as AdminEntity;
function item(id: number): EnquiryEntity {
  return {
    id,
    type: 'configured',
    typeId: null,
    typeNameAr: null,
    fullName: 'علي',
    organisation: 'Example',
    email: `person${id}@example.test`,
    telephone: null,
    countryCity: null,
    message: '=danger, "نص"\nnext',
    technicalDetails: null,
    language: 'AR',
    status: 'New',
    receivedAt: new Date('2026-11-14T21:00:00.000Z'),
    updatedAt: new Date('2026-11-14T21:00:00.000Z'),
    deletedAt: null,
  };
}
type Args = {
  q?: string;
  type?: string;
  status?: string;
  from?: Date;
  to?: Date;
  id?: number;
  start?: Date;
  now?: Date;
};
function setup(initial: EnquiryEntity[]) {
  const rows = initial.map((r) => ({ ...r }));
  let failActivity = false;
  const conditions: string[] = [];
  const activity = {
    record: jest.fn(() =>
      failActivity
        ? Promise.reject(new Error('audit failed'))
        : Promise.resolve({}),
    ),
  };
  const repo = {
    count: jest.fn((opts?: { where?: { status?: string } }) =>
      Promise.resolve(
        rows.filter(
          (r) =>
            !r.deletedAt &&
            (!opts?.where?.status || r.status === opts.where.status),
        ).length,
      ),
    ),
    findOne: jest.fn(({ where }: { where: { id: number } }) =>
      Promise.resolve(
        rows.find((r) => r.id === where.id && !r.deletedAt) ?? null,
      ),
    ),
    find: jest.fn(() =>
      Promise.resolve(
        rows
          .filter((r) => !r.deletedAt)
          .slice()
          .sort(
            (a, b) =>
              b.receivedAt.getTime() - a.receivedAt.getTime() || b.id - a.id,
          )
          .slice(0, 5),
      ),
    ),
    create: jest.fn((r: Partial<EnquiryEntity>) => r),
    save: jest.fn((r: EnquiryEntity) => {
      if (!r.id) {
        r.id = 1000 + rows.length;
        rows.push(r);
      }
      return Promise.resolve(r);
    }),
    softRemove: jest.fn((r: EnquiryEntity) => {
      r.deletedAt = new Date();
      return Promise.resolve(r);
    }),
    recover: jest.fn((r: EnquiryEntity) => {
      r.deletedAt = null;
      return Promise.resolve(r);
    }),
    createQueryBuilder: jest.fn(() => {
      let args: Args = {},
        skip = 0,
        take: number | undefined,
        includeDeleted = false,
        update = false;
      const data = () =>
        rows
          .filter(
            (r) =>
              (includeDeleted || !r.deletedAt) &&
              (!args.id || args.id === r.id) &&
              (!args.status || r.status === args.status) &&
              (!args.type || r.type === args.type) &&
              (!args.from || r.receivedAt >= args.from) &&
              (!args.to || r.receivedAt < args.to) &&
              (!args.start || r.receivedAt >= args.start) &&
              (!args.now || r.receivedAt <= args.now) &&
              (!args.q ||
                [r.fullName, r.email, r.organisation].some((v) =>
                  v.includes(args.q!.slice(1, -1)),
                )),
          )
          .sort(
            (a, b) =>
              b.receivedAt.getTime() - a.receivedAt.getTime() || b.id - a.id,
          );
      const qb = {
        andWhere: (sql: string, values: Args) => {
          conditions.push(sql);
          args = { ...args, ...values };
          return qb;
        },
        where: (sql: string, values: Args) => {
          conditions.push(sql);
          args = { ...args, ...values };
          return qb;
        },
        orderBy: () => qb,
        addOrderBy: () => qb,
        skip: (n: number) => {
          skip = n;
          return qb;
        },
        take: (n: number) => {
          take = n;
          return qb;
        },
        setLock: () => qb,
        withDeleted: () => {
          includeDeleted = true;
          return qb;
        },
        update: () => {
          update = true;
          return qb;
        },
        set: () => qb,
        execute: () => {
          if (update) for (const r of data()) r.status = 'Reviewed';
          return Promise.resolve({ affected: 1 });
        },
        getOne: () => Promise.resolve(data()[0] ?? null),
        getCount: () => Promise.resolve(data().length),
        getMany: () =>
          Promise.resolve(
            data().slice(skip, take === undefined ? undefined : skip + take),
          ),
      };
      return qb;
    }),
    manager: {
      transaction: async <T>(
        fn: (manager: { getRepository: () => unknown }) => Promise<T>,
      ): Promise<T> => {
        const snapshot = rows.map((r) => ({ ...r }));
        try {
          return await fn({ getRepository: () => repo });
        } catch (error) {
          rows.splice(0, rows.length, ...snapshot);
          throw error;
        }
      },
    },
  };
  const notifier = { send: jest.fn(() => Promise.resolve()) };
  const settings = {
    resolve: jest.fn(() =>
      Promise.resolve({ allowed: true, recipients: ['notify@example.test'] }),
    ),
  };
  const service = new EnquiriesService(
    repo as unknown as Repository<EnquiryEntity>,
    activity as unknown as ActivityLogService,
    settings,
    notifier,
  );
  return {
    service,
    rows,
    activity,
    repo,
    notifier,
    settings,
    conditions,
    fail: () => {
      failActivity = true;
    },
  };
}
describe('Enquiries service', () => {
  beforeEach(() =>
    jest.useFakeTimers().setSystemTime(new Date('2026-11-16T12:00:00Z')),
  );
  afterEach(() => jest.useRealTimers());
  it('uses Settings and saves even if notification fails', async () => {
    const x = setup([]);
    x.notifier.send.mockRejectedValueOnce(new Error('mail unavailable'));
    expect(
      await x.service.create({
        type: 'configured',
        fullName: 'Name',
        organisation: 'Org',
        email: 'a@example.test',
        message: 'Hello',
        language: 'EN',
      }),
    ).toEqual({ reference: 'E1000' });
    expect(x.rows).toHaveLength(1);
    expect(x.rows[0].status).toBe('New');
    x.settings.resolve.mockResolvedValueOnce({
      allowed: false,
      recipients: [],
    });
    await expect(
      x.service.create({
        type: 'unknown',
        fullName: 'Name',
        organisation: 'Org',
        email: 'a@example.test',
        message: 'Hello',
        language: 'EN',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(x.rows).toHaveLength(1);
    expect(() => new UnconfiguredEnquirySettings().resolve()).toThrow(
      ServiceUnavailableException,
    );
  });
  it('snapshots configured bilingual type and does not notify when persistence fails', async () => {
    const x = setup([]);
    x.settings.resolve.mockResolvedValueOnce({ allowed: true, recipients: ['notify@example.test'], typeId: 'type-id', typeName: { en: 'Original', ar: 'الأصلي' } } as any);
    const payload = { type: 'technical-support', fullName: 'Name', organisation: 'Org', email: 'a@example.test', message: 'Hello', language: 'EN' as const };
    await x.service.create(payload);
    expect(x.rows[0]).toMatchObject({ type: 'Original', typeNameAr: 'الأصلي', typeId: 'type-id', status: 'New', receivedAt: new Date('2026-11-16T12:00:00Z') });
    expect(x.notifier.send).toHaveBeenCalledWith(['notify@example.test'], 'E1000');
    x.repo.save.mockRejectedValueOnce(new Error('database unavailable'));
    await expect(x.service.create(payload)).rejects.toThrow('database unavailable');
    expect(x.notifier.send).toHaveBeenCalledTimes(1);
  });
  it('paginates 61 records and applies all filters in SQL with inclusive Riyadh bounds', async () => {
    const x = setup(Array.from({ length: 61 }, (_, i) => item(1000 + i)));
    const first = await x.service.list({});
    const second = await x.service.list({ page: 2 });
    expect(first.meta).toMatchObject({
      total: 61,
      filtered: 61,
      page: 1,
      perPage: 50,
    });
    expect(first.data).toHaveLength(50);
    expect(second.data).toHaveLength(11);
    const result = await x.service.list({
      q: 'person1001',
      status: 'New',
      type: 'configured',
      from: '2026-11-15',
      to: '2026-11-15',
    });
    expect(result.meta.filtered).toBe(1);
    expect(x.conditions.join(' ')).toContain('e.receivedAt >= :from');
    expect(x.conditions.join(' ')).toContain('e.receivedAt < :to');
    await expect(
      x.service.list({ from: '2026-11-16', to: '2026-11-15' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(x.service.list({ from: '2026-11-17' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
  it('filters identified types by ID and keeps old records in the legacy branch', async () => {
    const x = setup([item(1000)]);
    await x.service.list({ type: '10000000-0000-4000-8000-000000000001' });
    expect(x.conditions).toContain('e.typeId = :type');
    await x.service.list({ type: 'legacy:configured' });
    expect(x.conditions).toContain('e.typeId IS NULL AND e.type = :type');
  });
  it('opens only New automatically without audit and preserves Closed', async () => {
    const a = item(1000),
      b = { ...item(1001), status: 'Closed' as const };
    const x = setup([a, b]);
    expect((await x.service.get('E1000')).status).toBe('New');
    expect((await x.service.open('E1000')).status).toBe('Reviewed');
    expect((await x.service.open('E1001')).status).toBe('Closed');
    expect(x.activity.record).not.toHaveBeenCalled();
    expect(await x.service.countNew()).toBe(0);
  });
  it('records actual manual changes and deletion transactionally, and restores original status', async () => {
    const x = setup([item(1000)]);
    await x.service.setStatus('E1000', 'Closed', actor);
    expect(x.activity.record).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'enquiry_status_changed_manual',
        enquiryStatus: 'Closed',
      }),
      expect.anything(),
    );
    await x.service.setStatus('E1000', 'Closed', actor);
    expect(x.activity.record).toHaveBeenCalledTimes(1);
    await x.service.remove('E1000', actor);
    await expect(x.service.get('E1000')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(x.activity.record).toHaveBeenLastCalledWith(
      expect.objectContaining({
        type: 'enquiry_deleted',
        enquiryReference: 'E1000',
      }),
      expect.anything(),
    );
    expect((await x.service.restore('E1000', actor)).status).toBe('Closed');
  });
  it('rolls back status and deletion when activity recording fails', async () => {
    const x = setup([item(1000)]);
    x.fail();
    await expect(x.service.setStatus('E1000', 'Closed', actor)).rejects.toThrow(
      'audit failed',
    );
    expect(x.rows[0].status).toBe('New');
    await expect(x.service.remove('E1000', actor)).rejects.toThrow(
      'audit failed',
    );
    expect(x.rows[0].deletedAt).toBeNull();
  });
  it('only restores within the 30-day window and excludes deleted rows from counts', async () => {
    const expired = {
      ...item(1000),
      deletedAt: new Date('2026-10-17T12:00:00Z'),
    };
    const x = setup([expired]);
    expect(await x.service.countNew()).toBe(0);
    await expect(x.service.restore('E1000', actor)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    x.rows[0].deletedAt = new Date('2026-10-17T12:00:00.001Z');
    await x.service.restore('E1000', actor);
    expect(await x.service.countNew()).toBe(1);
  });
  it('shares counts, latest and Saudi 30-day start and exports every row with BOM, Arabic and safe formula escaping', async () => {
    const x = setup(Array.from({ length: 61 }, (_, i) => item(1000 + i)));
    expect(await x.service.countNew()).toBe(61);
    const dashboard = await x.service.dashboard();
    expect(dashboard.newCount).toBe(61);
    expect(dashboard.since).toBe('2026-10-17');
    expect(dashboard.latest).toHaveLength(5);
    expect(dashboard.latest.map((enquiry) => enquiry.reference)).toEqual([
      'E1060',
      'E1059',
      'E1058',
      'E1057',
      'E1056',
    ]);
    expect(x.rows.every((enquiry) => enquiry.status === 'New')).toBe(true);
    const csv = await x.service.exportCsv({ page: 2 });
    expect(csv.startsWith('\ufeff')).toBe(true);
    expect((csv.match(/E10\d\d/g) || []).length).toBe(61);
    expect(csv).toContain('علي');
    expect(csv).toContain('\'=danger, ""نص""');
    expect(csvCell('  =SUM(1,1)')).toBe('"\'  =SUM(1,1)"');
  });
});
