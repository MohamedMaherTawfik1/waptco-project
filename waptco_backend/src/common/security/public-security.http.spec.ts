import 'reflect-metadata';
import { Controller, Get, INestApplication } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { GlobalExceptionFilter } from '../filters/http-exception.filter';
import { envValidationSchema } from '../../config/env.validation';

@Controller('api/v1/public/security-test')
class PublicSecurityTestController {
  @Get()
  read() {
    return { ok: true };
  }
}

describe('public request throttling and proxy trust', () => {
  let app: INestApplication;
  async function start(trusted: string[] = []) {
    const module = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot([{ ttl: 60000, limit: 2 }])],
      controllers: [PublicSecurityTestController],
      providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
    }).compile();
    const instance = module.createNestApplication<NestExpressApplication>();
    if (trusted.length) instance.set('trust proxy', trusted);
    instance.useGlobalFilters(new GlobalExceptionFilter());
    await instance.init();
    app = instance;
    return instance.getHttpServer() as Parameters<typeof request>[0];
  }
  afterEach(async () => {
    if (app) await app.close();
  });
  it('rejects spoofed forwarded addresses and returns a safe 429', async () => {
    const server = await start();
    const url = '/api/v1/public/security-test';
    await request(server)
      .get(url)
      .set('X-Forwarded-For', '192.0.2.1')
      .expect(200);
    await request(server)
      .get(url)
      .set('X-Forwarded-For', '192.0.2.2')
      .expect(200);
    const result = await request(server)
      .get(url)
      .set('X-Forwarded-For', '192.0.2.3')
      .expect(429);
    expect(result.body).toEqual({ error: { code: 'RATE_LIMITED' } });
  });
  it('uses the client address only when the immediate proxy is trusted', async () => {
    const server = await start(['127.0.0.1', '::1']);
    const url = '/api/v1/public/security-test';
    await request(server)
      .get(url)
      .set('X-Forwarded-For', '192.0.2.1')
      .expect(200);
    await request(server)
      .get(url)
      .set('X-Forwarded-For', '192.0.2.1')
      .expect(200);
    await request(server)
      .get(url)
      .set('X-Forwarded-For', '192.0.2.1')
      .expect(429);
    await request(server)
      .get(url)
      .set('X-Forwarded-For', '192.0.2.2')
      .expect(200);
  });
  it('does not trust a spoofed address before an untrusted client hop', async () => {
    const server = await start(['127.0.0.1', '::1']);
    const url = '/api/v1/public/security-test';
    await request(server)
      .get(url)
      .set('X-Forwarded-For', '198.51.100.1, 192.0.2.10')
      .expect(200);
    await request(server)
      .get(url)
      .set('X-Forwarded-For', '198.51.100.2, 192.0.2.10')
      .expect(200);
    await request(server)
      .get(url)
      .set('X-Forwarded-For', '198.51.100.3, 192.0.2.10')
      .expect(429);
  });
  it('rejects unsafe or invalid proxy configuration', () => {
    const base = {
      FRONTEND_ORIGINS: '',
      DB_HOST: 'localhost',
      DB_DATABASE: 'test',
      DB_USERNAME: 'test',
      DB_PASSWORD: '',
    };
    for (const value of [
      'true',
      '0.0.0.0/0',
      '::/0',
      '127.0.0.1,',
      '10.0.0.1/99',
    ]) {
      expect(
        envValidationSchema.validate({ ...base, TRUSTED_PROXY_IPS: value })
          .error,
      ).toBeDefined();
    }
    expect(
      envValidationSchema.validate({
        ...base,
        TRUSTED_PROXY_IPS: '127.0.0.1,10.0.0.0/8',
      }).error,
    ).toBeUndefined();
  });
});
