/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-argument */
jest.mock('@nestjs/config', () => ({ ConfigService: class {} }));
jest.mock('@nestjs/typeorm', () => ({ InjectRepository: () => () => undefined }));
import { Test } from '@nestjs/testing';
import { APP_GUARD } from '@nestjs/core';
import request from 'supertest';
import { ResponseEnvelopeInterceptor } from '../../common/interceptors/response-envelope.interceptor';
import { AuthService } from '../auth/auth.service';
import { CsrfGuard, PermissionsGuard, SessionAuthGuard } from '../auth/auth.guards';
import { defaultSolutions } from '../solutions/solutions.defaults';
import { PAGES, defaultContent } from './pages-home.defaults';
import { PagesHomeService } from './pages-home.service';
import { PagesHomeController, PublicPagesHomeController } from './pages-home.controller';

it('serves seven public solution sections with one source fetch and a safe catalogue', async () => {
  const page = defaultContent(PAGES.find((p) => p.key === 'solutions')!) as Record<string, any>;
  page.hero.heading = { en: 'Solutions', ar: 'الحلول' };
  page.hero.image = '/uploads/settings/12345678-1234-1234-1234-123456789abc.jpg';
  page.processFramework.requirements = [{ label: { en: 'Water', ar: 'المياه' }, technologies: false, chemicals: true, support: false }];
  page.catalogueInformation.button.link = '/contact/?campaign=one#form';
  page.contact.button1.link = '/contact/?campaign=two#top';
  const rows = Object.entries(defaultSolutions()).reverse().map(([key, data]) => ({ ...data, key, anchor: key, number: ['technologies', 'chemicals', 'support'].indexOf(key) + 1, validationFields: { shortName: ['Maximum 20 characters.'] }, unexpected: 'private-secret' }));
  Object.assign(rows[0], { updatedAt: 'private-secret', imageName: 'private-secret', missingArabic: 3, imageMissing: true });
  Object.assign(rows[0].imageBadge, { privateField: 'private-secret' });
  Object.assign(rows[0].buttons[0], { privateField: 'private-secret' });
  rows[0].image = '/private/image.png';
  const catalogue = { data: [{ id: 'b', category: { en: 'B', ar: 'ب' }, families: [{ en: 'Family', ar: 'عائلة' }], availability: { code: 'In stock', en: 'In stock', ar: 'متوفر' }, order: 2, secret: 'private-secret' }, { id: 'a', category: { en: 'A', ar: 'أ' }, families: [], availability: { code: 'On enquiry', en: 'On enquiry', ar: 'عند الطلب' }, order: 1 }], meta: { updatedAt: '2026-11-01T00:00:00.000Z', updatedMonth: { en: 'Nov 2026', ar: 'نوفمبر 2026', secret: 'private-secret' } } };
  const sources = { publicPage: jest.fn(async () => ({ solutions: rows, catalogue })) };
  const repo = { findOne: jest.fn(async () => ({ content: page })) };
  const service = new PagesHomeService(repo as any, {} as any, sources as any, {} as any, {} as any, {} as any, {} as any, {} as any);
  const module = await Test.createTestingModule({ controllers: [PagesHomeController, PublicPagesHomeController], providers: [
    { provide: PagesHomeService, useValue: service }, { provide: AuthService, useValue: {} }, SessionAuthGuard, CsrfGuard, PermissionsGuard,
    { provide: APP_GUARD, useExisting: SessionAuthGuard }, { provide: APP_GUARD, useExisting: CsrfGuard }, { provide: APP_GUARD, useExisting: PermissionsGuard },
  ] }).compile();
  const app = module.createNestApplication(); app.useGlobalInterceptors(new ResponseEnvelopeInterceptor()); await app.init();
  try {
    const server = app.getHttpServer() as import('http').Server;
    const response = await request(server).get('/api/v1/public/pages-home/solutions').expect(200);
    const s = response.body.data.sections;
    expect(s.map((x: any) => x.key)).toEqual(['hero', 'processFramework', 'solutionSections', 'catalogueInformation', 'contact', 'technologies', 'chemicals', 'support']);
    expect(s[2].name).toBe('Solution sections (01–03)');
    expect(s[2].content).toEqual({});
    expect(s[2].external.map((x: any) => x.key)).toEqual(['technologies', 'chemicals', 'support']);
    expect(s[2].external[0].number).toBe(1);
    expect(s[2].external[0].anchor).toBe('technologies');
    expect(s[2].external[0]).not.toHaveProperty('validationFields');
    expect(s[2].external[2]).not.toHaveProperty('updatedAt');
    expect(s[2].external[2]).not.toHaveProperty('imageName');
    expect(s[2].external[2]).not.toHaveProperty('missingArabic');
    expect(s[2].external[2]).not.toHaveProperty('imageMissing');
    expect(s[2].external[0].name.en).toBe(rows[2].name.en);
    expect(rows[0].validationFields).toEqual({ shortName: ['Maximum 20 characters.'] });
    expect(s[0].content.heading.ar).toBe('الحلول');
    expect(s[0].external.map((x: any) => x.anchor)).toEqual(['#technologies', '#chemicals', '#support']);
    expect(s[1].external.map((x: any) => x.key)).toEqual(['technologies', 'chemicals', 'support']);
    expect(s[1].content.requirements[0]).toMatchObject({ technologies: false, chemicals: true, support: false });
    expect(s[7].content.image).toBeNull();
    expect(s[3].external.data.map((x: any) => x.id)).toEqual(['a', 'b']);
    expect(s[3].external.data[1].availability.ar).toBe('متوفر');
    expect(s[3].external.meta.updatedAt).toBe('2026-11-01T00:00:00.000Z');
    expect(s[3].content.button.link).toBe('/contact/?campaign=one#form');
    expect(s[4].content.button1.link).toBe('/contact/?campaign=two#top');
    expect(JSON.stringify(response.body)).not.toContain('private-secret');
    expect(sources.publicPage).toHaveBeenCalledTimes(1);
    expect(repo.findOne).toHaveBeenCalledTimes(1);
    await request(server).put('/pages-home/solutions').send({}).expect(401);
  } finally { await app.close(); }
});
