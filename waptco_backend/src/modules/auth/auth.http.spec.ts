jest.mock('@nestjs/config', () => ({
  ConfigService: class {
    get(_key: string, fallback: unknown) {
      return fallback;
    }
  },
}));
jest.mock('@nestjs/throttler', () => ({ Throttle: () => () => undefined }));
jest.mock('@nestjs/typeorm', () => ({
  InjectRepository: () => () => undefined,
}));
import {
  INestApplication,
  NotFoundException,
  RequestMethod,
  ServiceUnavailableException,
  ValidationPipe,
  ExecutionContext,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD, Reflector } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import * as argon2 from 'argon2';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { FindOperator, Repository } from 'typeorm';
import { Readable } from 'stream';
import { AdminEntity } from '../admins/entities/admin.entity';
import { ActivityLogController } from '../activity-log/activity-log.controller';
import { ActivityLogService } from '../activity-log/activity-log.service';
import {
  EnquiriesController,
  PublicEnquiriesController,
} from '../enquiries/enquiries.controller';
import { EnquiriesService } from '../enquiries/enquiries.service';
import { SettingsService } from '../settings/settings.service';
import { ResourcesService } from '../resources/resources.service';
import {
  ResourcesController,
  PublicResourcesController,
} from '../resources/resources.controller';
import {
  SettingsController,
  PublicSettingsController,
} from '../settings/settings.controller';
import { AuthController } from './auth.controller';
import { SessionAuthGuard, CsrfGuard, PermissionsGuard } from './auth.guards';
import { AuthService } from './auth.service';
import { SessionEntity } from './entities/session.entity';
import { ADMIN_PERMISSIONS } from './permission-catalog';
import { AdminsController } from '../admins/admins.controller';
import { AdminsService } from '../admins/admins.service';
import { DashboardController } from '../dashboard/dashboard.controller';
import { DashboardService } from '../dashboard/dashboard.service';
import { SolutionsController } from '../solutions/solutions.controller';
import { SolutionsService } from '../solutions/solutions.service';
import {
  IndustriesController,
  PublicIndustriesController,
} from '../industries/industries.controller';
import { IndustriesService } from '../industries/industries.service';
import {
  SeoController,
  PublicSeoController,
  CrawlerController,
} from '../seo/seo.controller';
import { SeoService } from '../seo/seo.service';
import { PagesHomeController } from '../pages-home/pages-home.controller';
import { PagesHomeService } from '../pages-home/pages-home.service';

describe('auth and protected activity HTTP', () => {
  let app: INestApplication;
  const admins: AdminEntity[] = [];
  const sessions = new Map<string, SessionEntity>();
  const adminRepo = {
    findOne: ({
      where,
    }: {
      where: { id?: string; email?: FindOperator<string> };
    }) =>
      Promise.resolve(
        admins.find(
          (a) =>
            !a.deletedAt &&
            (where.id
              ? a.id === where.id
              : a.email.toLowerCase() ===
                where.email?.objectLiteralParameters?.email),
        ) ?? null,
      ),
    save: (admin: AdminEntity) => Promise.resolve(admin),
  };
  const sessionRepo = {
    create: (s: SessionEntity) => s,
    save: (s: SessionEntity) => {
      sessions.set(s.id, s);
      return Promise.resolve(s);
    },
    findOne: ({ where }: { where: { id: string } }) => {
      const s = sessions.get(where.id);
      if (!s) return Promise.resolve(null);
      s.admin = admins.find((a) => a.id === s.adminId)!;
      return Promise.resolve(s);
    },
    update: ({ id }: { id: string }, fields: Partial<SessionEntity>) => {
      const s = sessions.get(id);
      if (!s) return Promise.resolve({ affected: 0 });
      Object.assign(s, fields);
      return Promise.resolve({ affected: 1 });
    },
    delete: ({ id }: { id: string }) =>
      Promise.resolve({ affected: sessions.delete(id) ? 1 : 0 }),
  };
  const activity = {
    list: jest.fn(() =>
      Promise.resolve({ data: [], displayed: 0, total: 0, admins: [] }),
    ),
    recent: jest.fn(() => Promise.resolve([])),
  };
  const enquiries = {
    create: jest.fn(() => {
      throw new ServiceUnavailableException();
    }),
    list: jest.fn(() => Promise.resolve({ data: [], meta: {} })),
    open: jest.fn(() => Promise.resolve({ status: 'Reviewed' })),
    setStatus: jest.fn(() => Promise.resolve({ status: 'Closed' })),
  };
  const settings = {
    typeOptions: jest.fn(),
    admin: jest.fn(() => ({ data: {}, lastUpdatedAt: null })),
    publicSettings: jest.fn(() => Promise.resolve({ branding: {} })),
    save: jest.fn((input: unknown) => Promise.resolve({ data: input })),
  };
  const resources = {
    publicLibrary: jest.fn(() =>
      Promise.resolve({ resources: [], categories: [], hero: [] }),
    ),
    publicFile: jest.fn((id: string) => {
      if (id.endsWith('2')) throw new NotFoundException();
      return Promise.resolve({
        stream: Readable.from(Buffer.from('%PDF-1.4')),
        file: { key: 'private.pdf', name: 'file.pdf', size: 8 },
      });
    }),
    list: jest.fn(() => Promise.resolve({ data: [], meta: {} })),
  };
  beforeAll(async () => {
    const passwordHash = await argon2.hash('a long test password');
    admins.push({
      id: '00000000-0000-4000-8000-000000000001',
      email: 'admin@example.test',
      fullName: 'Admin',
      status: 'active',
      permissions: ['activity-log:read', 'enquiries:read', 'settings:read'],
      passwordHash,
      bootstrapKey: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignInAt: null,
      deletedAt: null,
    });
    admins.push({
      ...admins[0],
      id: '00000000-0000-4000-8000-000000000002',
      email: 'noaccess@example.test',
      permissions: [],
    });
    Object.assign(adminRepo, {
      manager: {
        transaction: <T>(
          fn: (m: {
            getRepository: (
              entity: unknown,
            ) => typeof adminRepo | typeof sessionRepo;
            query: (sql: string, params?: unknown[]) => Promise<unknown>;
          }) => Promise<T>,
        ) =>
          fn({
            getRepository: (entity) =>
              entity === AdminEntity ? adminRepo : sessionRepo,
            query: (sql: string, params: unknown[] = []) => {
              if (sql.includes('UPDATE admins SET last_sign_in_at')) {
                const [signedInAt, id] = params as [Date, string];
                const target = admins.find((a) => a.id === id);
                if (target) target.lastSignInAt = signedInAt;
              }
              return Promise.resolve({ affectedRows: 1 });
            },
          }),
      },
    });
    const auth = new AuthService(
      adminRepo as unknown as Repository<AdminEntity>,
      sessionRepo as unknown as Repository<SessionEntity>,
      new ConfigService(),
    );
    const module = await Test.createTestingModule({
      controllers: [
        AuthController,
        ActivityLogController,
        EnquiriesController,
        PublicEnquiriesController,
        SettingsController,
        PublicSettingsController,
        ResourcesController,
        PublicResourcesController,
        AdminsController,
        DashboardController,
        SolutionsController,
        IndustriesController,
        PublicIndustriesController,
        SeoController,
        PublicSeoController,
        CrawlerController,
        PagesHomeController,
      ],
      providers: [
        { provide: AuthService, useValue: auth },
        { provide: ConfigService, useValue: new ConfigService() },
        { provide: ActivityLogService, useValue: activity },
        { provide: EnquiriesService, useValue: enquiries },
        { provide: SettingsService, useValue: settings },
        { provide: ResourcesService, useValue: resources },
        {
          provide: PagesHomeService,
          useValue: {
            list: () => ({ data: [] }),
            get: (key: string) => ({ key, content: {} }),
            publicContact: () => ({ sections: [{ key: 'enquiryForm', content: { successMessage: { en: 'Thank you', ar: 'شكراً' } } }] }),
            save: (key: string) => ({ key, updatedAt: new Date().toISOString() }),
          },
        },
        {
          provide: DashboardService,
          useValue: { get: () => ({ cards: { newEnquiries: 3 } }) },
        },
        {
          provide: SolutionsService,
          useValue: {
            list: () => ({ data: [] }),
            save: () => ({ key: 'technologies' }),
          },
        },
        {
          provide: IndustriesService,
          useValue: {
            list: () => ({ data: [] }),
            save: () => ({ key: 'industrial' }),
          },
        },
        {
          provide: SeoService,
          useValue: {
            list: () => ({ data: [] }),
            save: () => ({ key: 'home' }),
            publicPage: () => ({ title: 'Example' }),
            sitemap: () => '<?xml version="1.0"?><urlset/>',
            robots: () => 'User-agent: *\n',
          },
        },
        {
          provide: AdminsService,
          useValue: {
            list: () => ({ data: [] }),
            create: () => ({ id: 'new' }),
          },
        },
        SessionAuthGuard,
        CsrfGuard,
        PermissionsGuard,
        { provide: APP_GUARD, useExisting: SessionAuthGuard },
        { provide: APP_GUARD, useExisting: CsrfGuard },
        { provide: APP_GUARD, useExisting: PermissionsGuard },
      ],
    }).compile();
    app = module.createNestApplication();
    app.use(cookieParser());
    app.setGlobalPrefix('api/v1/admin', {
      exclude: [
        { path: 'api/v1/public/enquiries', method: RequestMethod.POST },
        { path: 'api/v1/public/settings', method: RequestMethod.GET },
        { path: 'api/v1/public/resources', method: RequestMethod.GET },
        { path: 'api/v1/public/industries', method: RequestMethod.GET },
        { path: 'api/v1/public/seo/:key/:lang', method: RequestMethod.GET },
        { path: 'sitemap.xml', method: RequestMethod.GET },
        { path: 'robots.txt', method: RequestMethod.GET },
        {
          path: 'api/v1/public/resources/:id/files/:language/:mode',
          method: RequestMethod.GET,
        },
      ],
    });
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });
  afterAll(async () => {
    await app.close();
  });
  it('returns 401 without session and gives each authenticated admin full access', async () => {
    await request(app.getHttpServer() as import('http').Server)
      .get('/api/v1/admin/activity-log')
      .expect(401);
    const agent = request.agent(app.getHttpServer() as import('http').Server);
    await agent
      .post('/api/v1/admin/auth/login')
      .send({
        email: 'noaccess@example.test',
        password: 'a long test password',
      })
      .expect(200);
    await agent.get('/api/v1/admin/activity-log').expect(200);
  });
  it('protects dashboard reads and allows the active admin role', async () => {
    const server = app.getHttpServer() as import('http').Server;
    await request(server).get('/api/v1/admin/dashboard').expect(401);
    const agent = request.agent(server);
    await agent
      .post('/api/v1/admin/auth/login')
      .send({
        email: 'noaccess@example.test',
        password: 'a long test password',
      })
      .expect(200);
    const response = await agent.get('/api/v1/admin/dashboard').expect(200);
    expect(response.body).toEqual({ data: { cards: { newEnquiries: 3 } } });
    admins[1].status = 'disabled';
    try {
      await agent.get('/api/v1/admin/dashboard').expect(401);
    } finally {
      admins[1].status = 'active';
    }
  });
  it('protects Solutions administration with a session and CSRF', async () => {
    const server = app.getHttpServer() as import('http').Server;
    await request(server).get('/api/v1/admin/solutions').expect(401);
    const agent = request.agent(server);
    const login = await agent
      .post('/api/v1/admin/auth/login')
      .send({ email: 'admin@example.test', password: 'a long test password' })
      .expect(200);
    const csrf = (login.body as { data: { csrfToken: string } }).data.csrfToken;
    await agent.get('/api/v1/admin/solutions').expect(200);
    await agent
      .put('/api/v1/admin/solutions/technologies')
      .send({})
      .expect(403);
    await agent
      .put('/api/v1/admin/solutions/technologies')
      .set('X-CSRF-Token', csrf)
      .send({})
      .expect(200);
  });
  it('allows an active Admin to read and save Pages & Home with CSRF, regardless of stored permission keys', async () => {
    const server = app.getHttpServer() as import('http').Server;
    await request(server).get('/api/v1/admin/pages-home').expect(401);
    const agent = request.agent(server);
    const login = await agent
      .post('/api/v1/admin/auth/login')
      .send({
        email: 'noaccess@example.test',
        password: 'a long test password',
      })
      .expect(200);
    const csrf = (login.body as { data: { csrfToken: string } }).data.csrfToken;
    await agent.get('/api/v1/admin/pages-home').expect(200);
    await agent.get('/api/v1/admin/pages-home/home').expect(200);
    await agent
      .put('/api/v1/admin/pages-home/home')
      .send({})
      .expect(403);
    await agent
      .put('/api/v1/admin/pages-home/home')
      .set('X-CSRF-Token', csrf)
      .send({})
      .expect(200);
  });
  it('serves public industries and protects administration with session and CSRF', async () => {
    const server = app.getHttpServer() as import('http').Server;
    await request(server).get('/api/v1/public/industries').expect(200);
    await request(server).get('/api/v1/admin/industries').expect(401);
    const agent = request.agent(server);
    const login = await agent
      .post('/api/v1/admin/auth/login')
      .send({ email: 'admin@example.test', password: 'a long test password' })
      .expect(200);
    const csrf = (login.body as { data: { csrfToken: string } }).data.csrfToken;
    await agent.get('/api/v1/admin/industries').expect(200);
    await agent.put('/api/v1/admin/industries/industrial').send({}).expect(403);
    await agent
      .put('/api/v1/admin/industries/industrial')
      .set('X-CSRF-Token', csrf)
      .send({})
      .expect(200);
  });
  it('serves root crawler files and public SEO while protecting admin writes', async () => {
    const server = app.getHttpServer() as import('http').Server;
    await request(server)
      .get('/sitemap.xml')
      .expect('Content-Type', /application\/xml/)
      .expect(200);
    await request(server)
      .get('/robots.txt')
      .expect('Content-Type', /text\/plain/)
      .expect(200);
    await request(server).get('/api/v1/public/seo/home/en').expect(200);
    await request(server).get('/api/v1/admin/seo').expect(401);
    const agent = request.agent(server);
    const login = await agent
      .post('/api/v1/admin/auth/login')
      .send({ email: 'admin@example.test', password: 'a long test password' })
      .expect(200);
    const csrf = (login.body as { data: { csrfToken: string } }).data.csrfToken;
    await agent.get('/api/v1/admin/seo').expect(200);
    await agent.put('/api/v1/admin/seo/home').send({}).expect(403);
    await agent
      .put('/api/v1/admin/seo/home')
      .set('X-CSRF-Token', csrf)
      .send({})
      .expect(200);
  });
  it('logs in, reads filtered activity, requires CSRF to log out and invalidates the session', async () => {
    const agent = request.agent(app.getHttpServer() as import('http').Server);
    const login = await agent
      .post('/api/v1/admin/auth/login')
      .send({ email: 'admin@example.test', password: 'a long test password' })
      .expect(200);
    const cookie = login.headers['set-cookie'] as unknown as string[];
    expect(cookie[0]).toMatch(/HttpOnly/i);
    const me = await agent.get('/api/v1/admin/auth/me').expect(200);
    const csrf = (me.body as { data: { csrfToken: string } }).data.csrfToken;
    await agent
      .get('/api/v1/admin/activity-log?from=2026-11-14&to=2026-11-14')
      .expect(200);
    expect(activity.list).toHaveBeenCalledWith(
      expect.objectContaining({ from: '2026-11-14', to: '2026-11-14' }),
    );
    await agent.get('/api/v1/admin/activity-log/recent').expect(200);
    await agent.post('/api/v1/admin/auth/logout').expect(403);
    await agent
      .post('/api/v1/admin/auth/logout')
      .set('X-CSRF-Token', csrf)
      .expect(204);
    await agent.get('/api/v1/admin/activity-log').expect(401);
    await request(app.getHttpServer() as import('http').Server)
      .get('/api/v1/admin/activity-log')
      .set('Cookie', cookie)
      .expect(401);
  });
  it('rejects incorrect passwords with 401 and inactive admins with valid password with 403 ACCOUNT_INACTIVE without creating sessions or modifying lastSignInAt', async () => {
    const server = app.getHttpServer() as import('http').Server;
    admins[0].lastSignInAt = null;
    const sessionsBefore = sessions.size;
    const badPwd = await request(server)
      .post('/api/v1/admin/auth/login')
      .send({ email: 'admin@example.test', password: 'wrong' })
      .expect(401);
    expect((badPwd.body as { error: { code: string } }).error.code).toBe(
      'UNAUTHENTICATED',
    );
    expect(admins[0].lastSignInAt).toBeNull();
    expect(sessions.size).toBe(sessionsBefore);

    admins[0].status = 'disabled';
    // Inactive admin + wrong password must NOT leak inactive status
    const disabledWrongPwd = await request(server)
      .post('/api/v1/admin/auth/login')
      .send({ email: 'admin@example.test', password: 'wrong' })
      .expect(401);
    expect(
      (disabledWrongPwd.body as { error: { code: string } }).error.code,
    ).toBe('UNAUTHENTICATED');
    expect(disabledWrongPwd.headers['set-cookie']).toBeUndefined();
    expect(admins[0].lastSignInAt).toBeNull();
    expect(sessions.size).toBe(sessionsBefore);

    // Inactive admin + valid password must return dedicated 403 ACCOUNT_INACTIVE
    const disabledValidPwd = await request(server)
      .post('/api/v1/admin/auth/login')
      .send({ email: 'admin@example.test', password: 'a long test password' })
      .expect(403);
    expect(
      (
        disabledValidPwd.body as {
          error: { code: string; fields?: { _form?: string[] } };
        }
      ).error.code,
    ).toBe('ACCOUNT_INACTIVE');
    expect(disabledValidPwd.headers['set-cookie']).toBeUndefined();
    expect(admins[0].lastSignInAt).toBeNull();
    expect(sessions.size).toBe(sessionsBefore);

    admins[0].status = 'active';
  });
  it('records last sign-in per admin without touching updatedAt, advances on re-login, and invalidates stale sessions', async () => {
    const server = app.getHttpServer() as import('http').Server;
    const agent = request.agent(server);
    const originalUpdatedAt = new Date('2026-01-15T10:00:00.000Z');
    admins[0].updatedAt = originalUpdatedAt;
    admins[0].lastSignInAt = null;
    admins[1].lastSignInAt = null;
    const firstLogin = await agent
      .post('/api/v1/admin/auth/login')
      .send({ email: 'ADMIN@example.test', password: 'a long test password' })
      .expect(200);
    expect(admins[0].lastSignInAt).toBeInstanceOf(Date);
    expect(admins[0].updatedAt).toBe(originalUpdatedAt);
    expect(admins[1].lastSignInAt).toBeNull();
    const firstIso = (admins[0].lastSignInAt as unknown as Date).toISOString();
    expect(
      (firstLogin.body as { data: { lastSignInAt: string; lastSignIn: string } })
        .data.lastSignInAt,
    ).toBe(firstIso);
    expect(
      (firstLogin.body as { data: { lastSignInAt: string; lastSignIn: string } })
        .data.lastSignIn,
    ).toBe(firstIso);
    const me = await agent.get('/api/v1/admin/auth/me').expect(200);
    expect(
      (me.body as { data: { lastSignInAt: string; lastSignIn: string } }).data
        .lastSignInAt,
    ).toBe(firstIso);
    expect(
      (me.body as { data: { lastSignInAt: string; lastSignIn: string } }).data
        .lastSignIn,
    ).toBe(firstIso);
    await new Promise((resolve) => setTimeout(resolve, 15));
    const secondLogin = await agent
      .post('/api/v1/admin/auth/login')
      .send({ email: 'admin@example.test', password: 'a long test password' })
      .expect(200);
    const secondDate = admins[0].lastSignInAt as unknown as Date;
    expect(secondDate.getTime()).toBeGreaterThan(new Date(firstIso).getTime());
    expect(
      (
        secondLogin.body as {
          data: { lastSignInAt: string; lastSignIn: string };
        }
      ).data.lastSignInAt,
    ).toBe(secondDate.toISOString());
    expect(admins[1].lastSignInAt).toBeNull();
    admins[0].status = 'disabled';
    await agent.get('/api/v1/admin/auth/me').expect(401);
    admins[0].status = 'active';
    await agent.get('/api/v1/admin/auth/me').expect(401);
    await agent
      .post('/api/v1/admin/auth/login')
      .send({ email: 'admin@example.test', password: 'a long test password' })
      .expect(200);
    admins[0].deletedAt = new Date();
    await agent.get('/api/v1/admin/auth/me').expect(401);
    await agent
      .post('/api/v1/admin/auth/login')
      .send({ email: 'admin@example.test', password: 'a long test password' })
      .expect(401);
    admins[0].deletedAt = null;
    await agent.get('/api/v1/admin/auth/me').expect(401);
  });
  it('protects admin endpoints with session and CSRF', async () => {
    const server = app.getHttpServer() as import('http').Server;
    await request(server).get('/api/v1/admin/admins').expect(401);
    const agent = request.agent(server);
    const login = await agent
      .post('/api/v1/admin/auth/login')
      .send({
        email: 'noaccess@example.test',
        password: 'a long test password',
      })
      .expect(200);
    const csrf = (login.body as { data: { csrfToken: string } }).data.csrfToken;
    expect(
      (login.body as { data: { permissions: string[] } }).data.permissions,
    ).toEqual(expect.arrayContaining([...ADMIN_PERMISSIONS, '*']));
    await agent.get('/api/v1/admin/admins').expect(200);
    await agent.post('/api/v1/admin/admins').send({}).expect(403);
    await agent
      .post('/api/v1/admin/admins')
      .set('X-CSRF-Token', csrf)
      .send({})
      .expect(201);
  });
  it('sets Cache-Control: no-store on auth endpoints, slides active >15-min sessions, and returns 401 SESSION_EXPIRED (never 403) on expired sessions', async () => {
    const server = app.getHttpServer() as import('http').Server;
    const agent = request.agent(server);
    const login = await agent
      .post('/api/v1/admin/auth/login')
      .send({
        email: 'admin@example.test',
        password: 'a long test password',
      })
      .expect(200);
    expect(login.headers['cache-control']).toContain('no-store');
    expect(login.headers.pragma).toBe('no-cache');

    // Simulate active session >15 minutes old (shorten expiresAt by 20 minutes)
    const allSessions = Array.from(sessions.values());
    const activeSession = allSessions[allSessions.length - 1];
    const agedExpiry = new Date(activeSession.expiresAt.getTime() - 20 * 60000);
    activeSession.expiresAt = agedExpiry;

    // Stale CSRF returns 403 CSRF_INVALID (never FORBIDDEN), and session slides forward
    const staleCsrfRes = await agent
      .post('/api/v1/admin/admins')
      .set('X-CSRF-Token', 'stale-token-value')
      .send({})
      .expect(403);
    expect((staleCsrfRes.body as { error: { code: string } }).error.code).toBe(
      'CSRF_INVALID',
    );
    expect(activeSession.expiresAt.getTime()).toBeGreaterThan(
      agedExpiry.getTime(),
    );

    // Refresh via /auth/me -> no-store headers, rotated CSRF, retry write succeeds
    const me = await agent.get('/api/v1/admin/auth/me').expect(200);
    expect(me.headers['cache-control']).toContain('no-store');
    expect(me.headers.pragma).toBe('no-cache');
    const freshCsrf = (me.body as { data: { csrfToken: string } }).data
      .csrfToken;
    await agent
      .post('/api/v1/admin/admins')
      .set('X-CSRF-Token', freshCsrf)
      .send({})
      .expect(201);

    // True expiry: set expiresAt in the past -> must return 401 SESSION_EXPIRED (never 403)
    activeSession.expiresAt = new Date(Date.now() - 5000);
    const expiredWrite = await agent
      .post('/api/v1/admin/admins')
      .set('X-CSRF-Token', freshCsrf)
      .send({})
      .expect(401);
    expect((expiredWrite.body as { error: { code: string } }).error.code).toBe(
      'SESSION_EXPIRED',
    );
    const expiredMe = await agent.get('/api/v1/admin/auth/me').expect(401);
    expect((expiredMe.body as { error: { code: string } }).error.code).toBe(
      'SESSION_EXPIRED',
    );
    expect(expiredMe.headers['cache-control']).toContain('no-store');
  });
  it('authorizes all current and future permissions for the active admin role', () => {
    const session = { admin: admins[1] };
    const context = {
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({ getRequest: () => ({ authSession: session }) }),
    } as unknown as ExecutionContext;
    for (const permission of [...ADMIN_PERMISSIONS, 'future-module:write']) {
      const reflector = {
        getAllAndOverride: () => permission,
      } as unknown as Reflector;
      expect(new PermissionsGuard(reflector).canActivate(context)).toBe(true);
    }
  });
  it('keeps contact submission public but fail-closed and requires session, permission and CSRF for admin actions', async () => {
    const server = app.getHttpServer() as import('http').Server;
    await request(server)
      .post('/api/v1/public/enquiries')
      .send({
        type: 'x',
        fullName: 'Name',
        organisation: 'Company',
        email: 'x@example.test',
        message: 'Hello',
        language: 'EN',
      })
      .expect(503);
    await request(server).get('/api/v1/admin/enquiries').expect(401);
    const noAccess = request.agent(server);
    await noAccess
      .post('/api/v1/admin/auth/login')
      .send({
        email: 'noaccess@example.test',
        password: 'a long test password',
      })
      .expect(200);
    await noAccess.get('/api/v1/admin/enquiries').expect(200);
    const admin = request.agent(server);
    const login = await admin
      .post('/api/v1/admin/auth/login')
      .send({ email: 'admin@example.test', password: 'a long test password' })
      .expect(200);
    const csrf = (login.body as { data: { csrfToken: string } }).data.csrfToken;
    await admin.get('/api/v1/admin/enquiries').expect(200);
    await admin.post('/api/v1/admin/enquiries/E1000/open').expect(403);
    await admin
      .post('/api/v1/admin/enquiries/E1000/open')
      .set('X-CSRF-Token', csrf)
      .expect(200);
    await admin
      .patch('/api/v1/admin/enquiries/E1000/status')
      .set('X-CSRF-Token', csrf)
      .send({ status: 'Closed' })
      .expect(200);
  });
  it('exposes public settings and protects admin settings with permissions', async () => {
    const server = app.getHttpServer() as import('http').Server;
    await request(server).get('/api/v1/public/settings').expect(200);
    await request(server).get('/api/v1/admin/settings').expect(401);
    const agent = request.agent(server);
    const login = await agent
      .post('/api/v1/admin/auth/login')
      .send({ email: 'admin@example.test', password: 'a long test password' })
      .expect(200);
    const csrf = (login.body as { data: { csrfToken: string } }).data.csrfToken;
    await agent.get('/api/v1/admin/settings').expect(200);
    await agent
      .put('/api/v1/admin/settings')
      .set('X-CSRF-Token', csrf)
      .send({})
      .expect(200);
  });
  it('passes JSON and multipart payloads through to the existing settings validation', async () => {
    const server = app.getHttpServer() as import('http').Server;
    const agent = request.agent(server);
    admins[0].permissions.push('settings:write');
    try {
      const login = await agent
        .post('/api/v1/admin/auth/login')
        .send({ email: 'admin@example.test', password: 'a long test password' })
        .expect(200);
      const csrf = (login.body as { data: { csrfToken: string } }).data
        .csrfToken;
      const payload = {
        contactInfo: { phone: 'invalid' },
        notifications: { emails: ['invalid'] },
      };
      const json = await agent
        .put('/api/v1/admin/settings')
        .set('X-CSRF-Token', csrf)
        .send(payload)
        .expect(200);
      expect((json.body as { data: unknown }).data).toEqual(payload);
      const multipart = await agent
        .put('/api/v1/admin/settings')
        .set('X-CSRF-Token', csrf)
        .field('payload', JSON.stringify(payload))
        .attach('headerLogo', Buffer.from('image'), 'logo.png')
        .expect(200);
      expect((multipart.body as { data: unknown }).data).toEqual(payload);
    } finally {
      admins[0].permissions = admins[0].permissions.filter(
        (permission) => permission !== 'settings:write',
      );
    }
  });
  it('protects admin resources and serves public PDFs with correct dispositions', async () => {
    const server = app.getHttpServer() as import('http').Server;
    const id = '00000000-0000-4000-8000-000000000001';
    await request(server).get('/api/v1/admin/resources').expect(401);
    await request(server).get('/api/v1/public/resources').expect(200);
    await request(server)
      .get(`/api/v1/public/resources/${id}/files/EN/preview`)
      .expect('Content-Type', /application\/pdf/)
      .expect('Content-Disposition', /^inline/)
      .expect(200);
    await request(server)
      .get(`/api/v1/public/resources/${id}/files/AR/download`)
      .expect('Content-Disposition', /^attachment/)
      .expect(200);
    await request(server)
      .get(
        '/api/v1/public/resources/00000000-0000-4000-8000-000000000002/files/EN/preview',
      )
      .expect(404);
  });
});
