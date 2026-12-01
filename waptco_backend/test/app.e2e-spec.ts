import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { HealthController } from '../src/health.controller';
import { API_PREFIX } from '../src/config/constants';

describe('health HTTP', () => {
  let app: INestApplication;
  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [HealthController],
    }).compile();
    app = module.createNestApplication();
    app.setGlobalPrefix(API_PREFIX);
    await app.init();
  });
  afterAll(async () => {
    await app.close();
  });
  it('serves the configured health route', async () => {
    await request(app.getHttpServer() as import('http').Server)
      .get('/api/v1/admin/health')
      .expect(200)
      .expect({ data: { status: 'ok' } });
  });
});
