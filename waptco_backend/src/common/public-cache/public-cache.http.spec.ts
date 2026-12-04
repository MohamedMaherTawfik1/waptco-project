import 'reflect-metadata';
import { Controller, Get, Put, Post, Delete } from '@nestjs/common';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { ThrottlerModule } from '@nestjs/throttler';
import request from 'supertest';
import { GlobalExceptionFilter } from '../filters/http-exception.filter';
import { PublicCacheInterceptor } from './public-cache.interceptor';
import { PublicCacheService } from './public-cache.service';
import { PublicThrottlerGuard } from './public-throttler.guard';

@Controller('api/v1/public/global')
class PublicTestController { @Get('header') header() { return { ok: true }; } }
@Controller('api/v1/admin/settings')
class AdminTestController { @Put() save() { return { ok: true }; } }
@Controller('api/v1/admin/pages-home')
class AdminPagesTestController { @Put('shared-blocks') save() { return { ok: true }; } }
@Controller('api/v1/public/pages-home')
class AboutTestController { @Get('about') get() { return { ok: true }; } @Get('solutions') solutions() { return { ok: true }; } @Get('industries') industries() { return { ok: true }; } @Get('partners') partners() { return { ok: true }; } @Get('resources') resources() { return { ok: true }; } @Get('contact') contact() { return { ok: true }; } }
@Controller('api/v1/public/resources')
class PdfTestController { @Get(':id/files/:language/:mode') file() { return { ok: true }; } }
@Controller('api/v1/admin/resources')
class ResourcesTestController { @Post() create() { return { ok: true }; } @Put('item') update() { return { ok: true }; } @Delete('item') remove() { return { ok: true }; } @Put('categories/item') category() { return { ok: true }; } }
@Controller('api/v1/admin/trash/resource')
class ResourceTrashTestController { @Post('item/restore') restore() { return { ok: true }; } }
@Controller('api/v1/admin/trash/resource-category')
class ResourceCategoryTrashTestController { @Post('item/restore') restore() { return { ok: true }; } }
@Controller('api/v1/admin/partners-technologies')
class PartnerTestController { @Post('partners') create() { return { ok: true }; } @Put('partners/item') save() { return { ok: true }; } @Delete('partners/item') remove() { return { ok: true }; } @Put('categories/item') category() { return { ok: true }; } }
@Controller('api/v1/admin/trash/partner')
class PartnerTrashTestController { @Post('item/restore') restore() { return { ok: true }; } }
@Controller('api/v1/admin/industries')
class IndustriesTestController { @Put('item') save() { return { ok: true }; } }
@Controller('api/v1/admin/chemical-catalogue')
class CatalogueTestController { @Put('item') save() { return { ok: true }; } @Delete('item') remove() { return { ok: true }; } }
@Controller('api/v1/admin/trash/chemical-catalogue')
class TrashTestController { @Post('item/restore') restore() { return { ok: true }; } }

it('returns 429 from the distributed limiter and invalidates successful admin writes', async () => {
  let allowed: boolean | undefined = true;
  const cache = { rate: jest.fn(async () => allowed), get: jest.fn(async (_: string, load: () => Promise<unknown>) => load()), invalidate: jest.fn(async () => undefined) };
  const module = await Test.createTestingModule({ imports: [ThrottlerModule.forRoot([{ ttl: 60000, limit: 2 }])], controllers: [PublicTestController, AdminTestController, AdminPagesTestController, AboutTestController, CatalogueTestController, TrashTestController, IndustriesTestController, PartnerTestController, PartnerTrashTestController, PdfTestController, ResourcesTestController, ResourceTrashTestController, ResourceCategoryTrashTestController], providers: [
    { provide: PublicCacheService, useValue: cache }, { provide: APP_GUARD, useClass: PublicThrottlerGuard }, { provide: APP_INTERCEPTOR, useClass: PublicCacheInterceptor },
  ] }).compile();
  const app = module.createNestApplication(); app.useGlobalFilters(new GlobalExceptionFilter()); await app.init();
  try {
    const server = app.getHttpServer() as import('http').Server;
    await request(server).get('/api/v1/public/global/header').expect(200);
    allowed = false;
    const blocked = await request(server).get('/api/v1/public/global/header').expect(429);
    expect(blocked.body).toEqual({ error: { code: 'RATE_LIMITED' } });
    await request(server).get('/api/v1/public/pages-home/about').expect(429);
    await request(server).get('/api/v1/public/pages-home/solutions').expect(429);
    await request(server).get('/api/v1/public/pages-home/industries').expect(429);
    await request(server).get('/api/v1/public/pages-home/partners').expect(429);
    await request(server).get('/api/v1/public/pages-home/resources').expect(429);
    await request(server).get('/api/v1/public/pages-home/contact').expect(429);
    await request(server).get('/api/v1/public/resources/id/files/EN/preview').expect(429);
    await request(server).put('/api/v1/admin/settings').expect(200);
    expect(cache.invalidate).toHaveBeenCalledTimes(1);
    await request(server).put('/api/v1/admin/pages-home/shared-blocks').expect(200);
    expect(cache.invalidate).toHaveBeenCalledTimes(2);
    await request(server).put('/api/v1/admin/chemical-catalogue/item').expect(200);
    await request(server).delete('/api/v1/admin/chemical-catalogue/item').expect(200);
    await request(server).post('/api/v1/admin/trash/chemical-catalogue/item/restore').expect(201);
    expect(cache.invalidate).toHaveBeenCalledTimes(5);
    await request(server).put('/api/v1/admin/industries/item').expect(200);
    expect(cache.invalidate).toHaveBeenCalledTimes(6);
    await request(server).post('/api/v1/admin/partners-technologies/partners').expect(201);
    await request(server).put('/api/v1/admin/partners-technologies/partners/item').send({ published: false }).expect(200);
    await request(server).delete('/api/v1/admin/partners-technologies/partners/item').expect(200);
    await request(server).put('/api/v1/admin/partners-technologies/categories/item').expect(200);
    await request(server).post('/api/v1/admin/trash/partner/item/restore').expect(201);
    expect(cache.invalidate).toHaveBeenCalledTimes(11);
    await request(server).post('/api/v1/admin/resources').expect(201);
    await request(server).put('/api/v1/admin/resources/item').expect(200);
    await request(server).delete('/api/v1/admin/resources/item').expect(200);
    await request(server).put('/api/v1/admin/resources/categories/item').expect(200);
    await request(server).post('/api/v1/admin/trash/resource/item/restore').expect(201);
    expect(cache.invalidate).toHaveBeenCalledTimes(16);
    await request(server).post('/api/v1/admin/trash/resource-category/item/restore').expect(201);
    expect(cache.invalidate).toHaveBeenCalledTimes(17);
    allowed = undefined;
    await request(server).get('/api/v1/public/global/header').expect(200);
    await request(server).get('/api/v1/public/global/header').expect(200);
    await request(server).get('/api/v1/public/global/header').expect(429);
  } finally { await app.close(); }
});
