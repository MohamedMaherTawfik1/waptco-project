import { HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as argon2 from 'argon2';
import { isEmail } from 'class-validator';
import { EntityManager, Raw, Repository } from 'typeorm';
import { AppException } from '../../common/errors/app.exception';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { SessionEntity } from '../auth/entities/session.entity';
import { ADMIN_PERMISSIONS } from '../auth/permission-catalog';
import { AdminInputDto } from './dto/admin-input.dto';
import { AdminEntity } from './entities/admin.entity';

@Injectable()
export class AdminsService {
  constructor(
    @InjectRepository(AdminEntity)
    private readonly admins: Repository<AdminEntity>,
    private readonly activity: ActivityLogService,
  ) {}
  private locked<T>(fn: (manager: EntityManager) => Promise<T>) {
    return this.admins.manager.transaction(async (manager) => {
      const rows = await manager.query<unknown[]>(
        'SELECT id FROM admin_mutation_lock WHERE id = 1 FOR UPDATE',
      );
      if (rows.length !== 1) throw new Error('Admin lock row missing');
      return fn(manager);
    });
  }
  private view(admin: AdminEntity, actorId: string) {
    const lastSignInAt = admin.lastSignInAt?.toISOString() ?? null;
    return {
      id: admin.id,
      fullName: admin.fullName,
      email: admin.email,
      status: admin.status,
      active: admin.status === 'active',
      updatedAt: admin.updatedAt?.toISOString() ?? null,
      lastSignIn: lastSignInAt,
      lastSignInAt,
      isCurrentAdmin: admin.id.toLowerCase() === actorId.toLowerCase(),
    };
  }
  private validate(dto: AdminInputDto, create: boolean) {
    const fields: Record<string, string[]> = {};
    if ((create || dto.fullName !== undefined) && !dto.fullName?.trim())
      fields.fullName = ['Full name is required.'];
    if (
      (create || dto.email !== undefined) &&
      (!dto.email?.trim() || !isEmail(dto.email.trim()))
    )
      fields.email = ['Enter a valid email address.'];
    const password = create ? dto.password : dto.newPassword;
    const requested = create || !!password || !!dto.confirmPassword;
    if (requested && !password)
      fields[create ? 'password' : 'newPassword'] = ['Password is required.'];
    else if (
      requested &&
      password &&
      (password.length < 8 ||
        !/[A-Z]/.test(password) ||
        !/[0-9]/.test(password) ||
        !/[^a-zA-Z0-9\s]/.test(password))
    )
      fields[create ? 'password' : 'newPassword'] = [
        'Use 8+ characters with an uppercase letter, a number and a symbol.',
      ];
    if (requested && (!dto.confirmPassword || password !== dto.confirmPassword))
      fields.confirmPassword = ['Passwords don’t match.'];
    if (create && dto.newPassword !== undefined)
      fields.newPassword = ['Unexpected field.'];
    if (!create && dto.password !== undefined)
      fields.password = ['Unexpected field.'];
    if (Object.keys(fields).length)
      throw new AppException(
        'VALIDATION_ERROR',
        HttpStatus.BAD_REQUEST,
        fields,
      );
    return requested ? password : undefined;
  }
  private email(value: string) {
    return value.trim().toLowerCase();
  }
  private async duplicate(
    repo: Repository<AdminEntity>,
    email: string,
    id?: string,
  ) {
    const other = await repo.findOne({
      where: {
        email: Raw((column) => `LOWER(TRIM(${column})) = :email`, { email }),
      },
    });
    if (other && other.id.toLowerCase() !== id?.toLowerCase())
      throw new AppException('CONFLICT', HttpStatus.CONFLICT, {
        email: ['An admin with this email already exists.'],
      });
  }
  private async getLocked(
    repo: Repository<AdminEntity>,
    id: string,
    withDeleted = false,
  ) {
    const admin = await repo.findOne({
      where: { id },
      withDeleted,
      lock: { mode: 'pessimistic_write' },
    });
    if (!admin) throw new NotFoundException();
    return admin;
  }
  async list(actor: AdminEntity) {
    const rows = await this.admins.find({
      order: { createdAt: 'ASC', id: 'ASC' },
    });
    return {
      data: rows.map((row) => this.view(row, actor.id)),
      meta: { total: rows.length },
    };
  }
  async get(id: string, actor: AdminEntity) {
    const admin = await this.admins.findOne({ where: { id } });
    if (!admin) throw new NotFoundException();
    return this.view(admin, actor.id);
  }
  async create(dto: AdminInputDto, actor: AdminEntity) {
    const password = this.validate(dto, true)!;
    const passwordHash = await argon2.hash(password);
    return this.locked(async (manager) => {
      const repo = manager.getRepository(AdminEntity);
      const email = this.email(dto.email!);
      await this.duplicate(repo, email);
      const admin = repo.create({
        fullName: dto.fullName!.trim(),
        email,
        passwordHash,
        status: dto.active === false ? 'disabled' : 'active',
        permissions: [...ADMIN_PERMISSIONS],
        bootstrapKey: null,
        lastSignInAt: null,
        deletedAt: null,
      });
      await repo.save(admin);
      await this.activity.record(
        {
          type: 'admin_added',
          adminId: actor.id,
          adminName: actor.fullName,
          itemId: admin.id,
          itemName: admin.fullName,
        },
        manager,
      );
      return this.view(admin, actor.id);
    });
  }
  async update(id: string, dto: AdminInputDto, actor: AdminEntity) {
    id = id.toLowerCase();
    const password = this.validate(dto, false);
    const passwordHash = password ? await argon2.hash(password) : undefined;
    return this.locked(async (manager) => {
      const repo = manager.getRepository(AdminEntity);
      const admin = await this.getLocked(repo, id);
      if (
        admin.id.toLowerCase() === actor.id.toLowerCase() &&
        dto.active === false
      )
        throw new AppException('CANNOT_MODIFY_SELF', HttpStatus.CONFLICT, {
          active: ['You can’t disable your own account.'],
        });
      const name =
        dto.fullName === undefined ? admin.fullName : dto.fullName.trim();
      const email =
        dto.email === undefined ? admin.email : this.email(dto.email);
      if (dto.email !== undefined) await this.duplicate(repo, email, id);
      const status =
        dto.active === undefined
          ? admin.status
          : dto.active
            ? 'active'
            : 'disabled';
      const passwordChanged =
        !!password &&
        !(await argon2.verify(admin.passwordHash, password).catch(() => false));
      const changed =
        name !== admin.fullName ||
        email !== admin.email ||
        status !== admin.status ||
        passwordChanged;
      if (!changed)
        return { ...this.view(admin, actor.id), passwordChanged: false };
      const revoke =
        passwordChanged || (admin.status === 'active' && status === 'disabled');
      Object.assign(admin, { fullName: name, email, status });
      if (passwordChanged) admin.passwordHash = passwordHash!;
      await repo.save(admin);
      if (revoke)
        await manager
          .getRepository(SessionEntity)
          .delete({ adminId: admin.id });
      await this.activity.record(
        {
          type: 'admin_updated',
          adminId: actor.id,
          adminName: actor.fullName,
          itemId: admin.id,
          itemName: admin.fullName,
        },
        manager,
      );
      return { ...this.view(admin, actor.id), passwordChanged };
    });
  }
  async remove(id: string, actor: AdminEntity) {
    id = id.toLowerCase();
    if (id === actor.id.toLowerCase())
      throw new AppException('CANNOT_MODIFY_SELF', HttpStatus.CONFLICT, {
        admin: ['You can’t delete your own account.'],
      });
    return this.locked(async (manager) => {
      const repo = manager.getRepository(AdminEntity);
      const admin = await this.getLocked(repo, id);
      admin.deletedAt = new Date();
      await repo.save(admin);
      await manager.getRepository(SessionEntity).delete({ adminId: admin.id });
      await this.activity.record(
        {
          type: 'admin_deleted',
          adminId: actor.id,
          adminName: actor.fullName,
          itemId: admin.id,
          itemName: admin.fullName,
        },
        manager,
      );
    });
  }
  async restore(id: string, actor: AdminEntity) {
    return this.locked(async (manager) => {
      const repo = manager.getRepository(AdminEntity);
      const admin = await this.getLocked(repo, id, true);
      if (
        !admin.deletedAt ||
        admin.deletedAt.getTime() <= Date.now() - 30 * 86400000
      )
        throw new NotFoundException();
      const email = this.email(admin.email);
      const other = await repo.findOne({
        where: {
          email: Raw((column) => `LOWER(TRIM(${column})) = :email`, { email }),
        },
      });
      if (other)
        throw new AppException('CONFLICT', HttpStatus.CONFLICT, {
          email: [
            `Can’t restore “${admin.fullName}”: another admin now uses ${admin.email}. Change that admin’s email first.`,
          ],
        });
      admin.deletedAt = null;
      await repo.save(admin);
      await this.activity.record(
        {
          type: 'item_restored',
          adminId: actor.id,
          adminName: actor.fullName,
          itemId: admin.id,
          itemName: admin.fullName,
        },
        manager,
      );
      return { ...this.view(admin, actor.id), adjustments: [] as string[] };
    });
  }
}
