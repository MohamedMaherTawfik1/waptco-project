jest.mock('@nestjs/config', () => ({ ConfigService: class {} }));
jest.mock('@nestjs/typeorm', () => ({
  InjectRepository: () => () => undefined,
}));
import { INestApplication, RequestMethod } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { Repository } from 'typeorm';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { AuthService } from '../auth/auth.service';
import {
  CsrfGuard,
  PermissionsGuard,
  SessionAuthGuard,
} from '../auth/auth.guards';
import { SettingsEntity } from '../settings/entities/settings.entity';
import { defaultSettings } from '../settings/settings.types';
import { SettingsService } from '../settings/settings.service';
import { SettingsMediaService } from '../settings/settings-media.service';
import { SolutionsService } from '../solutions/solutions.service';
import { GlobalComponentsController } from './global-components.controller';
import { GlobalComponentsService } from './global-components.service';

it('serves public allowlisted bilingual content, ordered anchors and live updates', async () => {
  jest
    .useFakeTimers({
      doNotFake: [
        'nextTick',
        'setImmediate',
        'clearImmediate',
        'setTimeout',
        'clearTimeout',
        'setInterval',
        'clearInterval',
        'queueMicrotask',
      ],
    })
    .setSystemTime(new Date('2026-12-31T21:01:00Z'));
  const payload = defaultSettings();
  payload.branding.headerLogo = '/uploads/settings/header.png';
  payload.branding.footerLogo = '/uploads/settings/footer.svg';
  payload.footer.copyright = { en: '© {year}', ar: 'حقوق {year}' };
  payload.socialLinks.instagram = 'http://unsafe.example';
  payload.socialLinks.facebook = 'https://user:password@example.test';
  const settings = new SettingsService(
    {
      findOne: async () => ({ payload }),
    } as unknown as Repository<SettingsEntity>,
    {} as SettingsMediaService,
    {} as ActivityLogService,
  );
  const list = ['support', 'chemicals', 'technologies'].map((key) => ({
    key,
    name: { en: `${key} EN`, ar: `${key} AR` },
    menuLabel: { en: `${key} menu`, ar: `${key} قائمة` },
    privateField: 'secret',
  }));
  const module = await Test.createTestingModule({
    controllers: [GlobalComponentsController],
    providers: [
      GlobalComponentsService,
      { provide: SettingsService, useValue: settings },
      {
        provide: SolutionsService,
        useValue: { list: async () => ({ data: list }) },
      },
      { provide: AuthService, useValue: {} },
      SessionAuthGuard,
      CsrfGuard,
      PermissionsGuard,
      { provide: APP_GUARD, useExisting: SessionAuthGuard },
      { provide: APP_GUARD, useExisting: CsrfGuard },
      { provide: APP_GUARD, useExisting: PermissionsGuard },
    ],
  }).compile();
  const app: INestApplication = module.createNestApplication();
  app.setGlobalPrefix('api/v1/admin', {
    exclude: [
      { path: 'api/v1/public/global/header', method: RequestMethod.GET },
      { path: 'api/v1/public/global/footer', method: RequestMethod.GET },
    ],
  });
  await app.init();
  try {
    const server = app.getHttpServer() as import('http').Server;
    const header = await request(server)
      .get('/api/v1/public/global/header')
      .expect(200);
    expect(Object.keys(header.body.data).sort()).toEqual([
      'branding',
      'solutions',
    ]);
    expect(header.body.data.branding.logo).toBe('/uploads/settings/header.png');
    expect(
      header.body.data.solutions.map((x: { anchor: string }) => x.anchor),
    ).toEqual(['#technologies', '#chemicals', '#support']);
    expect(header.body.data.solutions[0].name.ar).toBe('technologies AR');
    expect(JSON.stringify(header.body)).not.toContain('secret');
    const footer = await request(server)
      .get('/api/v1/public/global/footer')
      .expect(200);
    expect(Object.keys(footer.body.data).sort()).toEqual([
      'branding',
      'content',
      'socialLinks',
      'solutions',
    ]);
    expect(footer.body.data.content.copyright).toEqual({
      en: '© 2027',
      ar: 'حقوق 2027',
    });
    expect(payload.footer.copyright.en).toBe('© {year}');
    expect(footer.body.data.socialLinks).toMatchObject({
      instagram: '',
      youtube: '',
      facebook: '',
    });
    expect(footer.body.data.socialLinks.linkedin).toBe(
      payload.socialLinks.linkedin,
    );
    expect(footer.body.data.branding.logo).toBe('/uploads/settings/footer.svg');
    expect(
      footer.body.data.solutions.map((x: { key: string }) => x.key),
    ).toEqual(['technologies', 'chemicals', 'support']);
    expect(JSON.stringify(footer.body)).not.toContain('notifications');
    payload.footer.tagline.ar = 'محدث';
    const updated = await request(server)
      .get('/api/v1/public/global/footer')
      .expect(200);
    expect(updated.body.data.content.tagline.ar).toBe('محدث');
    payload.branding.headerLogo = 'C:\\private\\logo.png';
    const unsafe = await request(server)
      .get('/api/v1/public/global/header')
      .expect(200);
    expect(unsafe.body.data.branding.logo).toBeNull();
  } finally {
    await app.close();
    jest.useRealTimers();
  }
});
