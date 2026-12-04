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
class AboutTestController { @Get('about') get() { return { ok: true }; } @Get('solutions') solutions() { return { ok: true }; } @Get('industries') industries() { return { ok: true }; } }
@Controller('api/v1/admin/industries')
class IndustriesTestController { @Put('item') save() { return { ok: true }; } }
@Controller('api/v1/admin/chemical-catalogue')
class CatalogueTestController { @Put('item') save() { return { ok: true }; } @Delete('item') remove() { return { ok: true }; } }
@Controller('api/v1/admin/trash/chemical-catalogue')
class TrashTestController { @Post('item/restore') restore() { return { ok: true }; } }

it('returns 429 from the distributed limiter and invalidates successful admin writes', async () => {
  let allowed: boolean | undefined = true;
  const cache = { rate: jest.fn(async () => allowed), get: jest.fn(async (_: string, load: () => Promise<unknown>) => load()), invalidate: jest.fn(async () => undefined) };
  const module = await Test.createTestingModule({ imports: [ThrottlerModule.forRoot([{ ttl: 60000, limit: 2 }])], controllers: [PublicTestController, AdminTestController, AdminPagesTestController, AboutTestController, CatalogueTestController, TrashTestController, IndustriesTestController], providers: [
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
    allowed = undefined;
    await request(server).get('/api/v1/public/global/header').expect(200);
    await request(server).get('/api/v1/public/global/header').expect(200);
    await request(server).get('/api/v1/public/global/header').expect(429);
  } finally { await app.close(); }
});
