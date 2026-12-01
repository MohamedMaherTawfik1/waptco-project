/* eslint-disable @typescript-eslint/require-await */
jest.mock('@nestjs/typeorm', () => ({
  InjectRepository: () => () => undefined,
}));
import * as argon2 from 'argon2';
import { randomUUID } from 'crypto';
import { FindOperator, Repository } from 'typeorm';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { AdminsService } from './admins.service';
import { AdminEntity } from './entities/admin.entity';
const actor = {
  id: '11111111-1111-4111-8111-111111111111',
  fullName: 'Actor',
  email: 'actor@example.com',
  status: 'active',
  deletedAt: null,
} as AdminEntity;
const create = {
  fullName: 'Editor',
  email: 'EDITOR@example.com',
  password: 'Strong@123',
  confirmPassword: 'Strong@123',
};
function setup() {
  const rows: AdminEntity[] = [
    {
      ...actor,
      passwordHash: 'irrelevant',
      lastSignInAt: null,
      permissions: [],
      createdAt: new Date(),
      bootstrapKey: null,
    },
  ];
  const sessions: Array<{ id: string; adminId: string }> = [];
  const repo = {
    create: (data: Partial<AdminEntity>) =>
      ({ id: randomUUID(), createdAt: new Date(), ...data }) as AdminEntity,
    save: async (item: AdminEntity) => {
      const index = rows.findIndex((r) => r.id === item.id);
      if (index < 0) rows.push(item);
      else rows[index] = item;
      return item;
    },
    find: async () => rows.filter((row) => !row.deletedAt),
    findOne: async (options: {
      where: { id?: string; email?: FindOperator<string> };
      withDeleted?: boolean;
    }) =>
      rows.find(
        (row) =>
          (options.withDeleted || !row.deletedAt) &&
          (options.where.id === undefined || row.id === options.where.id) &&
          (options.where.email === undefined ||
            row.email.trim().toLowerCase() ===
              options.where.email.objectLiteralParameters?.email),
      ) ?? null,
  };
  const sessionRepo = {
    delete: async ({ adminId }: { adminId: string }) => {
      for (let i = sessions.length - 1; i >= 0; i--)
        if (sessions[i].adminId === adminId) sessions.splice(i, 1);
    },
  };
  const activity = { record: jest.fn(() => Promise.resolve()) };
  const manager = {
    query: async () => [{ id: 1 }],
    getRepository: (entity: unknown) =>
      entity === AdminEntity ? repo : sessionRepo,
  };
  let queue = Promise.resolve();
  const transaction = <T>(fn: (m: typeof manager) => Promise<T>) => {
    const run = queue.then(async () => {
      const oldRows = structuredClone(rows),
        oldSessions = structuredClone(sessions);
      try {
        return await fn(manager);
      } catch (error) {
        rows.splice(0, rows.length, ...oldRows);
        sessions.splice(0, sessions.length, ...oldSessions);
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
    sessions,
    activity,
    service: new AdminsService(
      repo as unknown as Repository<AdminEntity>,
      activity as unknown as ActivityLogService,
    ),
  };
}
describe('Admins', () => {
  it('creates a full-access admin, protects the hash and rejects case-insensitive duplicate email', async () => {
    const x = setup();
    const result = await x.service.create(create, actor);
    expect(result).toMatchObject({
      email: 'editor@example.com',
      active: true,
      lastSignIn: null,
      lastSignInAt: null,
      isCurrentAdmin: false,
    });
    expect(result).not.toHaveProperty('passwordHash');
    expect(await argon2.verify(x.rows[1].passwordHash, create.password)).toBe(
      true,
    );
    expect(x.activity.record).toHaveBeenLastCalledWith(
      expect.objectContaining({ type: 'admin_added', itemName: 'Editor' }),
      expect.anything(),
    );
    await expect(
      x.service.create({ ...create, email: 'EDITOR@EXAMPLE.COM' }, actor),
    ).rejects.toMatchObject({
      fields: { email: ['An admin with this email already exists.'] },
    });
    expect((await x.service.list(actor)).data[0].isCurrentAdmin).toBe(true);
  });
  it('rejects weak and mismatched passwords', async () => {
    const x = setup();
    await expect(
      x.service.create(
        { ...create, password: 'weak', confirmPassword: 'weak' },
        actor,
      ),
    ).rejects.toMatchObject({
      fields: {
        password: [
          'Use 8+ characters with an uppercase letter, a number and a symbol.',
        ],
      },
    });
    await expect(
      x.service.create({ ...create, confirmPassword: 'Other@123' }, actor),
    ).rejects.toMatchObject({
      fields: { confirmPassword: ['Passwords don’t match.'] },
    });
  });
  it('serializes simultaneous creates that use the same email with different case', async () => {
    const x = setup();
    const attempts = await Promise.allSettled([
      x.service.create(create, actor),
      x.service.create({ ...create, email: 'eDiToR@example.com' }, actor),
    ]);
    expect(
      attempts.filter((result) => result.status === 'fulfilled'),
    ).toHaveLength(1);
    expect(
      attempts.filter((result) => result.status === 'rejected'),
    ).toHaveLength(1);
  });
  it('updates without changing a password, avoids false audit records, and revokes sessions on password change', async () => {
    const x = setup();
    const admin = await x.service.create(create, actor);
    const original = x.rows[1].passwordHash;
    x.sessions.push({ id: 's1', adminId: admin.id });
    await x.service.update(admin.id, { fullName: 'Editor' }, actor);
    expect(x.activity.record).toHaveBeenCalledTimes(1);
    await x.service.update(
      admin.id,
      { fullName: 'New name', newPassword: '', confirmPassword: '' },
      actor,
    );
    expect(x.rows[1].passwordHash).toBe(original);
    expect(x.sessions).toHaveLength(1);
    await x.service.update(
      admin.id,
      { newPassword: 'Newpass@456', confirmPassword: 'Newpass@456' },
      actor,
    );
    expect(await argon2.verify(x.rows[1].passwordHash, 'Newpass@456')).toBe(
      true,
    );
    expect(x.sessions).toHaveLength(0);
    expect(x.activity.record).toHaveBeenLastCalledWith(
      expect.objectContaining({ type: 'admin_updated', itemName: 'New name' }),
      expect.anything(),
    );
  });
  it('blocks self-disable and self-delete, revokes sessions on disable and never recreates them', async () => {
    const x = setup();
    const admin = await x.service.create(create, actor);
    await expect(
      x.service.update(actor.id, { active: false }, actor),
    ).rejects.toMatchObject({ code: 'CANNOT_MODIFY_SELF' });
    await expect(x.service.remove(actor.id, actor)).rejects.toMatchObject({
      code: 'CANNOT_MODIFY_SELF',
    });
    x.sessions.push({ id: 's1', adminId: admin.id });
    await x.service.update(admin.id, { active: false }, actor);
    expect(x.sessions).toHaveLength(0);
    await x.service.update(admin.id, { active: true }, actor);
    expect(x.sessions).toHaveLength(0);
    expect(x.rows[1].status).toBe('active');
  });
  it('recognizes the same UUID regardless of letter case when blocking self changes', async () => {
    const x = setup();
    const self = {
      ...actor,
      id: 'abcdefab-cdef-4abc-8abc-abcdefabcdef',
    };
    x.rows[0].id = self.id;
    await expect(
      x.service.update(self.id.toUpperCase(), { active: false }, self),
    ).rejects.toMatchObject({ code: 'CANNOT_MODIFY_SELF' });
    await expect(
      x.service.remove(self.id.toUpperCase(), self),
    ).rejects.toMatchObject({ code: 'CANNOT_MODIFY_SELF' });
  });
  it('soft deletes and restores with hash retained, rejects email reuse and expires after 30 days', async () => {
    const x = setup();
    const admin = await x.service.create(create, actor);
    const hash = x.rows[1].passwordHash;
    x.sessions.push({ id: 's1', adminId: admin.id });
    await x.service.remove(admin.id, actor);
    expect(x.sessions).toHaveLength(0);
    expect(x.rows[1].deletedAt).toBeInstanceOf(Date);
    expect(x.activity.record).toHaveBeenLastCalledWith(
      expect.objectContaining({ type: 'admin_deleted', itemName: 'Editor' }),
      expect.anything(),
    );
    const other = await x.service.create(
      { ...create, fullName: 'Other' },
      actor,
    );
    await expect(x.service.restore(admin.id, actor)).rejects.toMatchObject({
      fields: {
        email: [
          'Can’t restore “Editor”: another admin now uses editor@example.com. Change that admin’s email first.',
        ],
      },
    });
    await x.service.remove(other.id, actor);
    await x.service.restore(admin.id, actor);
    expect(x.rows.find((r) => r.id === admin.id)!.passwordHash).toBe(hash);
    expect(x.sessions).toHaveLength(0);
    expect(x.activity.record).toHaveBeenLastCalledWith(
      expect.objectContaining({ type: 'item_restored', itemName: 'Editor' }),
      expect.anything(),
    );
    await x.service.remove(admin.id, actor);
    x.rows.find((r) => r.id === admin.id)!.deletedAt = new Date(
      Date.now() - 30 * 86400000,
    );
    await expect(x.service.restore(admin.id, actor)).rejects.toBeDefined();
  });
  it('rolls back changes and session revocation when logging fails', async () => {
    const x = setup();
    const admin = await x.service.create(create, actor);
    x.sessions.push({ id: 's1', adminId: admin.id });
    x.activity.record.mockRejectedValueOnce(new Error('audit failed'));
    await expect(
      x.service.update(admin.id, { active: false }, actor),
    ).rejects.toThrow('audit failed');
    expect(x.rows.find((r) => r.id === admin.id)!.status).toBe('active');
    expect(x.sessions).toHaveLength(1);
  });
  it('returns UTC ISO lastSignInAt and lastSignIn in admin list and detail views', async () => {
    const x = setup();
    const admin = await x.service.create(create, actor);
    const signedInAt = new Date('2026-12-01T14:25:30.123Z');
    x.rows.find((r) => r.id === admin.id)!.lastSignInAt = signedInAt;
    const listed = (await x.service.list(actor)).data;
    const actorView = listed.find((item) => item.id === actor.id)!;
    const adminView = listed.find((item) => item.id === admin.id)!;
    expect(actorView.lastSignInAt).toBeNull();
    expect(actorView.lastSignIn).toBeNull();
    expect(adminView.lastSignInAt).toBe('2026-12-01T14:25:30.123Z');
    expect(adminView.lastSignIn).toBe('2026-12-01T14:25:30.123Z');
    const detail = await x.service.get(admin.id, actor);
    expect(detail.lastSignInAt).toBe('2026-12-01T14:25:30.123Z');
    expect(detail.lastSignIn).toBe('2026-12-01T14:25:30.123Z');
  });
});
