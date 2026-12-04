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
import { defaultIndustries } from '../industries/industries.defaults';
import { PAGES, defaultContent } from './pages-home.defaults';
import { PagesHomeService } from './pages-home.service';
import { PagesHomeController, PublicPagesHomeController } from './pages-home.controller';

it('returns six allowlisted bilingual sections, shared CTA and protected admin endpoints', async () => {
  const page = (key: string) => defaultContent(PAGES.find((p) => p.key === key)!);
  const about = page('about') as Record<string, any>, home = page('home'), shared = page('shared-blocks') as Record<string, any>;
  about.hero.heading = { en: 'About us', ar: 'عن الشركة' };
  about.hero.image = '/uploads/settings/12345678-1234-1234-1234-123456789abc.jpg';
  about.hero.privateSecret = 'private-secret';
  about.groupRelationship.image = '/private/secret.jpg';
  shared.contactCta.heading = { en: 'Contact', ar: 'تواصل' };
  shared.contactCta.button1.link = '/contact/?type=test#form';
  const rows = [{ key: 'about', content: about }, { key: 'shared-blocks', content: shared }];
  const repo = { find: jest.fn(async () => rows), findOne: jest.fn(async ({ where }: any) => ({ content: where.key === 'home' ? home : shared })) };
  const settings = { publicSettings: jest.fn(async () => ({ contactInfo: { headOffice: { en: 'HQ', ar: 'المقر' }, businessHours: { en: 'Hours', ar: 'ساعات' }, phone: '', publicEmail: '', mapLink: '', secret: 'private-secret' } })) };
  const solutions = { list: async () => ({ data: Object.entries(defaultSolutions()).map(([key, content]) => ({ ...content, key })) }) };
  const industries = { list: async () => ({ data: Object.entries(defaultIndustries()).map(([key, content]) => ({ ...content, key })) }) };
  const service = new PagesHomeService(repo as any, {} as any, solutions as any, industries as any, {} as any, {} as any, settings as any, {} as any);
  const module = await Test.createTestingModule({ controllers: [PagesHomeController, PublicPagesHomeController], providers: [
    { provide: PagesHomeService, useValue: service }, { provide: AuthService, useValue: {} }, SessionAuthGuard, CsrfGuard, PermissionsGuard,
    { provide: APP_GUARD, useExisting: SessionAuthGuard }, { provide: APP_GUARD, useExisting: CsrfGuard }, { provide: APP_GUARD, useExisting: PermissionsGuard },
  ] }).compile();
  const app = module.createNestApplication(); app.useGlobalInterceptors(new ResponseEnvelopeInterceptor()); await app.init();
  try {
    const server = app.getHttpServer() as import('http').Server;
    const result = await request(server).get('/api/v1/public/pages-home/about').expect(200);
    const sections = result.body.data.sections;
    expect(sections.map((s: any) => s.key)).toEqual(['hero', 'overview', 'visionMission', 'whyWaptco', 'groupRelationship', 'contact']);
    expect(sections[0].content.heading.ar).toBe('عن الشركة');
    expect(sections[0].content.keyFacts).toHaveLength(3);
    expect(sections[1].content.cards).toHaveLength(3);
    expect(sections[3].content.items).toHaveLength(3);
    expect(sections[4].content.image).toBeNull();
    expect(sections[0].content.image).toBe(about.hero.image);
    expect(JSON.stringify(result.body)).not.toContain('private-secret');
    expect(repo.find).toHaveBeenCalledTimes(1);
    const homeResult = await request(server).get('/api/v1/public/pages-home/home').expect(200);
    expect(sections[5]).toEqual(homeResult.body.data.sections[8]);
    expect(sections[5].external.contactInfo.headOffice.ar).toBe('المقر');
    expect(sections[5].content.button1.link).toBe('/contact/?type=test#form');
    await request(server).put('/pages-home/about').send({}).expect(401);
    about.hero.keyFacts.pop();
    await request(server).get('/api/v1/public/pages-home/about').expect(503);
  } finally { await app.close(); }
});
