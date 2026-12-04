/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-argument */
jest.mock('@nestjs/config', () => ({ ConfigService: class {} }));
jest.mock('@nestjs/typeorm', () => ({ InjectRepository: () => () => undefined }));
import { Test } from '@nestjs/testing';
import { APP_GUARD } from '@nestjs/core';
import request from 'supertest';
import { ResponseEnvelopeInterceptor } from '../../common/interceptors/response-envelope.interceptor';
import { AuthService } from '../auth/auth.service';
import { CsrfGuard, PermissionsGuard, SessionAuthGuard } from '../auth/auth.guards';
import { PartnersTechnologiesService } from '../partners-technologies/partners-technologies.service';
import { PAGES, defaultContent } from './pages-home.defaults';
import { PagesHomeService } from './pages-home.service';
import { PagesHomeController, PublicPagesHomeController } from './pages-home.controller';
import { publicDiscussApplication } from './public-home';

it('serves published partners once, ordered and allowlisted with the shared CTA', async () => {
  const page = defaultContent(PAGES.find((p) => p.key === 'partners')!) as Record<string, any>;
  const shared = defaultContent(PAGES.find((p) => p.key === 'shared-blocks')!) as Record<string, any>;
  page.hero.heading = { en: 'Partners', ar: 'الشركاء' }; page.hero.imageCaption = { en: 'Caption', ar: 'التسمية' };
  page.relationships.link.link = '/partners/?q=test#directory';
  shared.discussApplication.button.link = '/contact/?type=test#form';
  const txt = { en: 'English', ar: 'عربي', privateField: 'private-secret' };
  const records = [1, 2, 3, 4, 5, 6].map((n) => ({ id: `p${n}`, name: txt, sector: txt, description: txt, group: txt, basedIn: txt, linkLabel: txt, sourceNote: txt, logo: '/uploads/settings/12345678-1234-1234-1234-123456789abc.webp', relationshipType: n === 1 ? 'Group company' : n === 2 ? 'Technology partner' : 'Authorised partner', externalLink: n === 2 ? 'http://unsafe.example' : 'https://example.com/?q=1#x', order: n, showInHero: true, published: n !== 5, deletedAt: n === 6 ? new Date() : null, internal: 'private-secret' }));
  const cats = [{ id: 'c2', name: txt, description: txt, order: 2, deletedAt: null }, { id: 'c1', name: txt, description: txt, order: 1, deletedAt: null }, { id: 'deleted', name: txt, description: txt, order: 3, deletedAt: new Date() }];
  const partnersRepo = { find: jest.fn(async (options: any) => records.filter((p) => !p.deletedAt && p.published === options.where.published).sort((a, b) => a.order - b.order)) };
  const catsRepo = { find: jest.fn(async () => cats.filter((c) => !c.deletedAt).sort((a, b) => a.order - b.order)) };
  const partnerService = new PartnersTechnologiesService(partnersRepo as any, catsRepo as any, {} as any, {} as any);
  const pagesRepo = { find: jest.fn(async () => [{ key: 'partners', content: page }, { key: 'shared-blocks', content: shared }]) };
  const service = new PagesHomeService(pagesRepo as any, {} as any, {} as any, {} as any, {} as any, partnerService, {} as any, {} as any);
  const module = await Test.createTestingModule({ controllers: [PagesHomeController, PublicPagesHomeController], providers: [
    { provide: PagesHomeService, useValue: service }, { provide: AuthService, useValue: {} }, SessionAuthGuard, CsrfGuard, PermissionsGuard,
    { provide: APP_GUARD, useExisting: SessionAuthGuard }, { provide: APP_GUARD, useExisting: CsrfGuard }, { provide: APP_GUARD, useExisting: PermissionsGuard },
  ] }).compile();
  const app = module.createNestApplication(); app.useGlobalInterceptors(new ResponseEnvelopeInterceptor()); await app.init();
  try {
    const server = app.getHttpServer() as import('http').Server;
    const response = await request(server).get('/api/v1/public/pages-home/partners').expect(200);
    const s = response.body.data.sections;
    expect(s.map((x: any) => x.key)).toEqual(['hero', 'relationships', 'directory', 'categories', 'approvedProfile', 'callToAction']);
    expect(s[0].content.heading.ar).toBe('الشركاء');
    expect(s[0].external.partners.map((x: any) => x.id)).toEqual(['p1', 'p2', 'p3']);
    expect(s[0].external.en).toEqual(['English (English)', 'English (English)', 'English (English)']);
    expect(s[1].content.imageCaption.ar).toBe('التسمية');
    expect(s[1].content.link.link).toBe('/partners/?q=test#directory');
    expect(s[2].external.map((x: any) => x.id)).toEqual(['p1', 'p2', 'p3', 'p4']);
    expect(s[2].external[0].relationship.ar).toBe('إحدى شركات تميمي للطاقة');
    expect(s[2].external[1].relationship.ar).toBe('شريك تقني معتمد');
    expect(s[2].external[2].relationship.ar).toBe('شريك معتمد');
    expect(s[2].external[1].externalLink).toBeNull();
    expect(s[2].external[0].externalLink).toBe('https://example.com/?q=1#x');
    expect(s[3].external.map((x: any) => x.id)).toEqual(['c1', 'c2']);
    expect(s[4].content.items).toHaveLength(6);
    expect(s[5].external).toEqual(publicDiscussApplication(shared));
    const resourcesController = new PublicPagesHomeController({ get: async () => ({ key: 'resources', name: 'Resources', path: '/en/resources/', sections: [{ key: 'callToAction', name: 'Call to action', content: shared.discussApplication, external: { privateField: 'private-secret' }, sharedBlock: 'discussApplication' }] }) } as any);
    const resources = await resourcesController.get('resources');
    expect(resources.sections[0].external).toEqual(s[5].external);
    expect(JSON.stringify(response.body)).not.toContain('private-secret');
    expect(pagesRepo.find).toHaveBeenCalledTimes(1); expect(partnersRepo.find).toHaveBeenCalledTimes(1); expect(catsRepo.find).toHaveBeenCalledTimes(1);
    expect(partnersRepo.find.mock.calls[0][0].where).toEqual({ published: true });
    await request(server).put('/pages-home/partners').send({}).expect(401);
    records.forEach((p) => { p.published = false; });
    const empty = await request(server).get('/api/v1/public/pages-home/partners').expect(200);
    expect(empty.body.data.sections[2].external).toEqual([]);
  } finally { await app.close(); }
});
