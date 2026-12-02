import { HttpStatus, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as argon2 from 'argon2';
import { createHash, randomBytes, timingSafeEqual } from 'crypto';
import { Raw, Repository } from 'typeorm';
import { AppException } from '../../common/errors/app.exception';
import { AdminEntity } from '../admins/entities/admin.entity';
import { LoginDto } from './dto/login.dto';
import { SessionEntity } from './entities/session.entity';
import { ADMIN_PERMISSIONS } from './permission-catalog';
const hash = (value: string) =>
  createHash('sha256').update(value).digest('hex');
const token = () => randomBytes(32).toString('base64url');
@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(AdminEntity)
    private readonly admins: Repository<AdminEntity>,
    @InjectRepository(SessionEntity)
    private readonly sessions: Repository<SessionEntity>,
    private readonly config: ConfigService,
  ) {}
  private sessionTtlMs(): number {
    return this.config.get<number>('auth.sessionTtlMinutes', 480) * 60000;
  }
  async login(dto: LoginDto) {
    const admin = await this.admins.findOne({
      where: {
        email: Raw((column) => `LOWER(TRIM(${column})) = :email`, {
          email: dto.email.trim().toLowerCase(),
        }),
      },
    });
    if (!admin) {
      await argon2.hash(dto.password);
      throw new UnauthorizedException();
    }
    return this.admins.manager.transaction(async (manager) => {
      const admins = manager.getRepository(AdminEntity);
      const locked = await admins.findOne({
        where: { id: admin.id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!locked) throw new UnauthorizedException();
      const valid = await argon2
        .verify(locked.passwordHash, dto.password)
        .catch(() => false);
      if (
        !valid ||
        locked.deletedAt ||
        locked.email.trim().toLowerCase() !== dto.email.trim().toLowerCase()
      )
        throw new UnauthorizedException();
      if (locked.status !== 'active') {
        throw new AppException('ACCOUNT_INACTIVE', HttpStatus.FORBIDDEN, {
          _form: [
            'This administrator account is inactive. Please contact a system administrator.',
          ],
        });
      }
      const raw = token(),
        csrf = token();
      const expiresAt = new Date(Date.now() + this.sessionTtlMs());
      const sessions = manager.getRepository(SessionEntity);
      await sessions.save(
        sessions.create({
          id: hash(raw),
          adminId: locked.id,
          csrfHash: hash(csrf),
          expiresAt,
        }),
      );
      const signedInAt = new Date();
      await manager.query(
        'UPDATE admins SET last_sign_in_at = ? WHERE id = ?',
        [signedInAt, locked.id],
      );
      locked.lastSignInAt = signedInAt;
      return { raw, csrf, expiresAt, admin: locked };
    });
  }
  async findSession(raw: string): Promise<SessionEntity | null> {
    if (!raw || raw.length > 256) return null;
    const session = await this.sessions.findOne({
      where: { id: hash(raw) },
      relations: ['admin'],
    });
    if (!session) return null;
    if (
      session.expiresAt <= new Date() ||
      !session.admin ||
      session.admin.status !== 'active' ||
      session.admin.deletedAt
    ) {
      await this.sessions.delete({ id: session.id });
      return null;
    }
    const ttlMs = this.sessionTtlMs();
    const now = Date.now();
    const slideThresholdMs = Math.min(60000, Math.floor(ttlMs / 2));
    if (session.expiresAt.getTime() < now + ttlMs - slideThresholdMs) {
      const renewed = new Date(now + ttlMs);
      await this.sessions.update({ id: session.id }, { expiresAt: renewed });
      session.expiresAt = renewed;
    }
    return session;
  }
  async rotateCsrf(session: SessionEntity): Promise<string> {
    const csrf = token();
    const renewed = new Date(Date.now() + this.sessionTtlMs());
    const result = await this.sessions.update(
      { id: session.id },
      { csrfHash: hash(csrf), expiresAt: renewed },
    );
    if (!result.affected) throw new UnauthorizedException();
    session.expiresAt = renewed;
    return csrf;
  }
  verifyCsrf(session: SessionEntity, value: string | undefined): boolean {
    if (!value || value.length > 256) return false;
    const expected = Buffer.from(session.csrfHash, 'hex'),
      actual = Buffer.from(hash(value), 'hex');
    return (
      expected.length === actual.length && timingSafeEqual(expected, actual)
    );
  }
  async logout(session: SessionEntity): Promise<void> {
    await this.sessions.delete({ id: session.id });
  }
  view(admin: AdminEntity, csrfToken: string) {
    const lastSignInAt = admin.lastSignInAt?.toISOString() ?? null;
    return {
      id: admin.id,
      fullName: admin.fullName,
      email: admin.email,
      lastSignIn: lastSignInAt,
      lastSignInAt,
      permissions: [
        ...new Set([...ADMIN_PERMISSIONS, ...(admin.permissions ?? []), '*']),
      ],
      csrfToken,
    };
  }
}
