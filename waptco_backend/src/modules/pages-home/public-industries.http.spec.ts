/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-argument */
jest.mock('@nestjs/config', () => ({ ConfigService: class {} }));
jest.mock('@nestjs/typeorm', () => ({ InjectRepository: () => () => undefined }));
import { Test } from '@nestjs/testing';
import { APP_GUARD } from '@nestjs/core';
import request from 'supertest';
import { ResponseEnvelopeInterceptor } from '../../common/interceptors/response-envelope.interceptor';
import { AuthService } from '../auth/auth.service';
import { CsrfGuard, PermissionsGuard, SessionAuthGuard } from '../auth/auth.guards';
import { defaultIndustries } from '../industries/industries.defaults';
import { PAGES, defaultContent } from './pages-home.defaults';
import { PagesHomeService } from './pages-home.service';
import { PagesHomeController, PublicPagesHomeController } from './pages-home.controller';
import { publicDiscussApplication } from './public-home';

it('serves six bilingual sections and reuses a single industry fetch and shared CTA', async () => {
  const page = defaultContent(PAGES.find((p) => p.key === 'industries')!) as Record<string, any>;
  const shared = defaultContent(PAGES.find((p) => p.key === 'shared-blocks')!) as Record<string, any>;
  page.hero.heading = { en: 'Industries', ar: 'الصناعات' };
  page.hero.link.link = '/industries/?x=1#applications';
  shared.discussApplication.heading = { en: 'Discuss', ar: 'ناقش' };
  shared.discussApplication.button.link = '/contact/?type=test#form';
  shared.discussApplication.backgroundImage = '/uploads/settings/12345678-1234-1234-1234-123456789abc.jpg';
  const rows = Object.entries(defaultIndustries()).reverse().map(([key, content]) => ({ ...content, key, validationFields: { secret: 'private-secret' }, imageName: 'private-secret' }));
  rows[0].image = '/private/secret.jpg';
  Object.assign(rows[2].highlights[0], { secret: 'private-secret' });
  const repo = { find: jest.fn(async () => [{ key: 'industries', content: page }, { key: 'shared-blocks', content: shared }]) };
  const industries = { list: jest.fn(async () => ({ data: rows })) };
  const service = new PagesHomeService(repo as any, {} as any, {} as any, industries as any, {} as any, {} as any, {} as any, {} as any);
  const module = await Test.createTestingModule({ controllers: [PagesHomeController, PublicPagesHomeController], providers: [
    { provide: PagesHomeService, useValue: service }, { provide: AuthService, useValue: {} }, SessionAuthGuard, CsrfGuard, PermissionsGuard,
    { provide: APP_GUARD, useExisting: SessionAuthGuard }, { provide: APP_GUARD, useExisting: CsrfGuard }, { provide: APP_GUARD, useExisting: PermissionsGuard },
  ] }).compile();
  const app = module.createNestApplication(); app.useGlobalInterceptors(new ResponseEnvelopeInterceptor()); await app.init();
  try {
    const server = app.getHttpServer() as import('http').Server;
    const response = await request(server).get('/api/v1/public/pages-home/industries').expect(200);
    const s = response.body.data.sections;
    expect(s.map((x: any) => x.key)).toEqual(['hero', 'requirementsOverview', 'industrySections', 'discovery', 'capabilities', 'callToAction']);
    expect(s[0].content.heading.ar).toBe('الصناعات');
    expect(s[0].content.link.link).toBe('/industries/?x=1#applications');
    expect(s[0].external.map((x: any) => x.key)).toEqual(['industrial', 'potable', 'process']);
    expect(s[0].external.map((x: any) => x.anchor)).toEqual(s[2].external.map((x: any) => x.anchor));
    expect(s[2].external.map((x: any) => x.number)).toEqual(['01', '02', '03']);
    expect(s[2].external[2].tagIcon).toBe('Loop');
    expect(s[2].external[2].highlights).toEqual([]);
    expect(Object.keys(s[2].external[0].bullets[0]).sort()).toEqual(['ar', 'en']);
    expect(s[2].external[2].image).toBeNull();
    expect(s[1].content.items).toHaveLength(4);
    expect(s[3].content.cards.map((x: any) => x.number)).toEqual(['01', '02', '03', '04']);
    expect(s[4].content.cards.map((x: any) => x.number)).toEqual(['01', '02', '03']);
    expect(s[5].external).toEqual(publicDiscussApplication(shared));
    expect(s[5].content.heading.ar).toBe('ناقش');
    expect(s[5].content.button.link).toBe('/contact/?type=test#form');
    expect(JSON.stringify(response.body)).not.toContain('private-secret');
    expect(repo.find).toHaveBeenCalledTimes(1);
    expect(industries.list).toHaveBeenCalledTimes(1);
    await request(server).put('/pages-home/industries').send({}).expect(401);
    page.discovery.cards.pop();
    await request(server).get('/api/v1/public/pages-home/industries').expect(503);
  } finally { await app.close(); }
});
