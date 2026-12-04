/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-argument */
jest.mock('@nestjs/config', () => ({ ConfigService: class {} }));
jest.mock('@nestjs/typeorm', () => ({ InjectRepository: () => () => undefined }));
import { Readable } from 'node:stream';
import { Test } from '@nestjs/testing';
import { APP_GUARD } from '@nestjs/core';
import request from 'supertest';
import { ResponseEnvelopeInterceptor } from '../../common/interceptors/response-envelope.interceptor';
import { AuthService } from '../auth/auth.service';
import { CsrfGuard, PermissionsGuard, SessionAuthGuard } from '../auth/auth.guards';
import { ResourcesService } from '../resources/resources.service';
import { PublicResourcesController } from '../resources/resources.controller';
import { PAGES, defaultContent } from './pages-home.defaults';
import { PagesHomeService } from './pages-home.service';
import { PagesHomeController, PublicPagesHomeController } from './pages-home.controller';
import { publicDiscussApplication } from './public-home';

it('serves public resources and streams authorized PDFs with fallback', async () => {
  const page = defaultContent(PAGES.find((p) => p.key === 'resources')!) as Record<string, any>;
  const shared = defaultContent(PAGES.find((p) => p.key === 'shared-blocks')!) as Record<string, any>;
  page.hero.heading = { en: 'Resources', ar: 'الموارد' }; page.hero.button2.link = '/contact/?x=1#form';
  shared.discussApplication.heading = { en: 'Discuss', ar: 'ناقش' };
  const t = { en: 'Title', ar: 'عنوان', privateField: 'private-secret' };
  const c1 = { id: 'c1', name: t, slug: 'safety-documentation', order: 1, deletedAt: null };
  const c2 = { id: 'c2', name: t, slug: 'empty', order: 2, deletedAt: null };
  const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
  const file = { key: 'private-path-secret', name: 'a.pdf', size: 10 };
  const base = { title: t, description: t, category: c1, categoryId: 'c1', format: 'PDF', pages: 3, featured: true, status: 'Published', fileEn: file, fileAr: null, deletedAt: null };
  const rows = [1, 2, 3, 4, 5, 6, 7].map((n) => ({ ...base, id: id(n), order: n, status: n === 5 ? 'Hidden' : 'Published', deletedAt: n === 6 ? new Date() : null, format: n === 3 ? 'Listing' : 'PDF', fileEn: n === 2 ? null : file }));
  const resourcesRepo = {
    find: jest.fn(async (options: any) => rows.filter((r) => !r.deletedAt && r.status === options.where.status).sort((a, b) => a.order - b.order)),
    findOne: jest.fn(async (options: any) => rows.find((r) => r.id === options.where.id && r.status === options.where.status && !r.deletedAt) ?? null),
  };
  const categoriesRepo = { find: jest.fn(async () => [c1, c2]) };
  const storage = { open: jest.fn(async () => Readable.from(Buffer.from('%PDF-test'))) };
  const resourceService = new ResourcesService(resourcesRepo as any, categoriesRepo as any, {} as any, storage as any);
  const pagesRepo = { find: jest.fn(async () => [{ key: 'resources', content: page }, { key: 'shared-blocks', content: shared }]) };
  const pages = new PagesHomeService(pagesRepo as any, {} as any, {} as any, {} as any, resourceService, {} as any, {} as any, {} as any);
  const module = await Test.createTestingModule({ controllers: [PagesHomeController, PublicPagesHomeController, PublicResourcesController], providers: [
    { provide: PagesHomeService, useValue: pages }, { provide: ResourcesService, useValue: resourceService }, { provide: AuthService, useValue: {} }, SessionAuthGuard, CsrfGuard, PermissionsGuard,
    { provide: APP_GUARD, useExisting: SessionAuthGuard }, { provide: APP_GUARD, useExisting: CsrfGuard }, { provide: APP_GUARD, useExisting: PermissionsGuard },
  ] }).compile();
  const app = module.createNestApplication(); app.useGlobalInterceptors(new ResponseEnvelopeInterceptor()); await app.init();
  try {
    const server = app.getHttpServer() as import('http').Server;
    const response = await request(server).get('/api/v1/public/pages-home/resources').expect(200);
    const s = response.body.data.sections;
    expect(s.map((x: any) => x.key)).toEqual(['hero', 'categories', 'library', 'callToAction']);
    expect(s[0].content.heading.ar).toBe('الموارد');
    expect(s[0].content.button2.link).toBe('/contact/?x=1#form');
    expect(s[0].external).toHaveLength(3);
    expect(s[1].external.map((x: any) => x.published)).toEqual([5, 0]);
    expect(s[1].external[0].filterLink).toBe('/resources/?category=safety-documentation#library');
    expect(s[2].total).toBe(5);
    expect(s[2].external[1].fileState).toBe('File not yet supplied');
    expect(s[2].external[1].files.EN).toBeNull();
    expect(s[2].external[2].format).toBe('Listing'); expect(s[2].external[2].pages).toBeNull();
    expect(s[3].external).toEqual(publicDiscussApplication(shared));
    expect(JSON.stringify(response.body)).not.toContain('private-secret');
    expect(pagesRepo.find).toHaveBeenCalledTimes(1); expect(resourcesRepo.find).toHaveBeenCalledTimes(1); expect(categoriesRepo.find).toHaveBeenCalledTimes(1);
    const preview = await request(server).get(`/api/v1/public/resources/${id(1)}/files/AR/preview`).expect(200);
    expect(preview.headers['content-disposition']).toMatch(/^inline;/); expect(storage.open).toHaveBeenCalledWith(file);
    const download = await request(server).get(`/api/v1/public/resources/${id(1)}/files/EN/download`).expect(200);
    expect(download.headers['content-disposition']).toMatch(/^attachment;/);
    await request(server).get(`/api/v1/public/resources/${id(5)}/files/EN/download`).expect(404);
    await request(server).get(`/api/v1/public/resources/${id(6)}/files/EN/download`).expect(404);
    await request(server).get(`/api/v1/public/resources/${id(2)}/files/EN/download`).expect(404);
    await request(server).get(`/api/v1/public/resources/${id(3)}/files/EN/download`).expect(404);
    await request(server).get('/api/v1/public/resources/../../private/files/EN/download').expect(404);
    await request(server).put('/pages-home/resources').send({}).expect(401);
  } finally { await app.close(); }
});
