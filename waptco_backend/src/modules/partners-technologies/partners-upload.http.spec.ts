jest.mock('@nestjs/config', () => ({ ConfigService: class {} }));
jest.mock('@nestjs/typeorm', () => ({ InjectRepository: () => () => undefined }));
import { BadRequestException, INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import sharp from 'sharp';
import request from 'supertest';
import { promises as fs } from 'fs';
import os from 'os';
import path from 'path';
import { PartnersTechnologiesController } from './partners-technologies.controller';
import { PartnersTechnologiesService } from './partners-technologies.service';
import { PartnersMediaService } from './partners-media.service';
import { SettingsMediaService } from '../settings/settings-media.service';
import { GlobalExceptionFilter } from '../../common/filters/http-exception.filter';

it('receives and validates a selected transparent PNG in the logo multipart field', async () => {
  const media = new PartnersMediaService(
    new SettingsMediaService({ get: () => '.' } as unknown as ConfigService),
  );
  const savePartner = jest.fn(async (_dto, file: Express.Multer.File) => {
    const prepared = await media.prepare(file);
    return { logo: '/uploads/settings/test.png', format: prepared.ext };
  });
  const module = await Test.createTestingModule({
    controllers: [PartnersTechnologiesController],
    providers: [{ provide: PartnersTechnologiesService, useValue: { savePartner } }],
  }).compile();
  const app: INestApplication = module.createNestApplication();
  app.use((req: { authSession?: unknown }, _res: unknown, next: () => void) => {
    req.authSession = { admin: { id: 'test' } };
    next();
  });
  await app.init();
  try {
    const logo = await sharp({
      create: { width: 400, height: 20, channels: 4, background: { r: 1, g: 2, b: 3, alpha: 0 } },
    }).png().toBuffer();
    const response = await request(app.getHttpServer() as import('http').Server)
      .post('/partners-technologies/partners')
      .field('payload', JSON.stringify({
        name: { en: 'Partner', ar: 'شريك' },
        sector: { en: 'Water', ar: 'مياه' },
        description: { en: 'Description', ar: 'وصف' },
        relationshipType: 'Technology partner',
        order: 1,
      }))
      .attach('logo', logo, { filename: 'logo.png', contentType: 'image/png' })
      .expect(201);
    expect(response.body.data.format).toBe('.png');
    expect(savePartner.mock.calls[0][1].fieldname).toBe('logo');
  } finally {
    await app.close();
  }
});

it('validates real multipart image bytes and writes accepted logos to isolated storage', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'waptco-partner-upload-'));
  const media = new PartnersMediaService(new SettingsMediaService({ get: () => root } as unknown as ConfigService));
  const savePartner = jest.fn(async (_dto, file: Express.Multer.File | undefined) => {
    if (!file) throw new BadRequestException('Image is required.');
    const prepared = await media.prepare(file);
    return { logo: await media.write(prepared.data, prepared.ext) };
  });
  const module = await Test.createTestingModule({ controllers: [PartnersTechnologiesController], providers: [{ provide: PartnersTechnologiesService, useValue: { savePartner } }] }).compile();
  const app = module.createNestApplication();
  app.useGlobalFilters(new GlobalExceptionFilter());
  app.use((req: { authSession?: unknown }, _res: unknown, next: () => void) => { req.authSession = { admin: { id: 'test' } }; next(); });
  await app.init();
  const payload = JSON.stringify({ name: { en: 'Partner', ar: 'شريك' }, sector: { en: 'Water', ar: 'مياه' }, description: { en: 'Description', ar: 'وصف' }, relationshipType: 'Technology partner', order: 1 });
  const png = await sharp({ create: { width: 400, height: 10, channels: 4, background: { r: 1, g: 2, b: 3, alpha: 0 } } }).png().toBuffer();
  const jpg = await sharp(png).flatten({ background: 'white' }).jpeg().toBuffer();
  const webp = await sharp(png).webp().toBuffer();
  const opaqueWebp = await sharp(png).flatten({ background: 'white' }).webp().toBuffer();
  const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 100"><circle cx="20" cy="20" r="10"/></svg>');
  const cases: Array<[string, string, Buffer, number]> = [
    ['logo.png', 'image/png', png, 201], ['logo.PNG', 'image/png', png, 201],
    ['logo.png', 'application/octet-stream', png, 201], ['logo.png', '', png, 201],
    ['logo.svg', 'image/svg+xml', svg, 201], ['logo.svg', 'application/octet-stream', svg, 201],
    ['logo.jpg', 'image/jpeg', jpg, 201], ['logo.jpeg', 'image/jpeg', jpg, 201],
    ['logo.webp', 'image/webp', webp, 201], ['logo.jpg', 'image/jpg', jpg, 201],
    ['logo.jfif', 'image/jpeg', jpg, 201], ['logo.png', 'image/png', jpg, 400],
    ['logo.webp', 'application/octet-stream', webp, 201],
    ['opaque.webp', 'image/webp', opaqueWebp, 201],
    ['logo.jfif', 'application/octet-stream', jpg, 201],
    ['logo.jpeg', 'image/png', jpg, 400], ['logo.webp', 'image/jpeg', webp, 400],
    ['logo.svg', 'image/svg+xml', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="100"><script/></svg>'), 400],
    ['logo.png', 'image/png', png.subarray(0, 32), 400],
    ['logo.png', 'image/png', Buffer.alloc(5 * 1024 * 1024 + 2, 1), 413],
  ];
  try {
    for (const [name, mime, bytes, status] of cases) {
      const response = await request(app.getHttpServer() as import('http').Server)
        .post('/partners-technologies/partners').field('payload', payload)
        .attach('logo', bytes, { filename: name, contentType: mime || 'application/octet-stream' }).expect(status);
      if (status === 201) {
        const url = response.body.data.logo as string;
        const stored = await fs.readFile(path.join(root, 'settings', path.basename(url)));
        expect(stored).not.toHaveLength(0);
        if (name.toLowerCase().endsWith('.webp')) expect((await sharp(stored).metadata()).format).toBe('webp');
        if (/\.(jpe?g|jfif)$/i.test(name)) expect((await sharp(stored).metadata()).format).toBe('jpeg');
        await media.remove(url);
      }
    }
    await request(app.getHttpServer() as import('http').Server).post('/partners-technologies/partners').field('payload', payload).expect(400);
    const arabic = await request(app.getHttpServer() as import('http').Server)
      .post('/partners-technologies/partners').set('X-Locale', 'ar').field('payload', payload)
      .attach('logo', jpg, { filename: 'logo.gif', contentType: 'image/gif' }).expect(400);
    expect(arabic.body.error.fields.logo[0]).toContain('PNG');
    expect(await fs.readdir(path.join(root, 'settings'))).toEqual([]);
  } finally {
    await app.close();
    await fs.rmdir(path.join(root, 'settings')).catch(() => undefined);
    await fs.rmdir(root);
  }
});
