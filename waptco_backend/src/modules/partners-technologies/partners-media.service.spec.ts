jest.mock('@nestjs/config', () => ({ ConfigService: class {} }));
import { ConfigService } from '@nestjs/config';
import sharp from 'sharp';
import { SettingsMediaService } from '../settings/settings-media.service';
import { PartnersMediaService } from './partners-media.service';
const service = new PartnersMediaService(
  new SettingsMediaService({
    get: () => './public/uploads',
  } as unknown as ConfigService),
);
const file = (buffer: Buffer, name: string, mimetype: string) =>
  ({
    buffer,
    originalname: name,
    mimetype,
    size: buffer.length,
  }) as Express.Multer.File;
describe('Partner logo validation', () => {
  it('accepts a valid transparent PNG when the client supplies a generic MIME type', async () => {
    const png = await sharp({ create: { width: 400, height: 10, channels: 4, background: { r: 1, g: 2, b: 3, alpha: 0 } } }).png().toBuffer();
    await expect(service.prepare(file(png, 'logo.png', 'application/octet-stream'))).resolves.toMatchObject({ ext: '.png' });
  });
  it('checks PNG content and width and accepts opaque logos', async () => {
    const png = await sharp({
      create: {
        width: 400,
        height: 10,
        channels: 4,
        background: { r: 1, g: 2, b: 3, alpha: 0 },
      },
    })
      .png()
      .toBuffer();
    await expect(
      service.prepare(file(png, 'logo.png', 'image/png')),
    ).resolves.toMatchObject({ ext: '.png' });
    const opaque = await sharp({
      create: {
        width: 400,
        height: 10,
        channels: 4,
        background: { r: 0, g: 0, b: 0, alpha: 1 },
      },
    })
      .png()
      .toBuffer();
    await expect(
      service.prepare(file(opaque, 'logo.png', 'image/png')),
    ).resolves.toMatchObject({ ext: '.png' });
    const small = await sharp({
      create: {
        width: 399,
        height: 10,
        channels: 4,
        background: { r: 1, g: 2, b: 3, alpha: 0 },
      },
    })
      .png()
      .toBuffer();
    await expect(
      service.prepare(file(small, 'logo.png', 'image/png')),
    ).rejects.toMatchObject({ fields: { logo: ['errors.partner.logo_width'] } });
    await expect(
      service.prepare(file(Buffer.from('fake'), 'logo.png', 'image/png')),
    ).rejects.toMatchObject({ fields: { logo: ['errors.partner.logo_invalid'] } });
  });
  it('rejects unsafe SVG and accepts valid opaque or transparent SVG', async () => {
    const svg = (body: string) =>
      file(Buffer.from(body), 'logo.svg', 'image/svg+xml');
    await expect(
      service.prepare(
        svg(
          '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 100"><circle cx="20" cy="20" r="10"/></svg>',
        ),
      ),
    ).resolves.toMatchObject({ ext: '.svg' });
    await expect(
      service.prepare(
        svg(
          '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="100"><rect width="400" height="100"/></svg>',
        ),
      ),
    ).resolves.toMatchObject({ ext: '.svg' });
    await expect(
      service.prepare(
        svg(
          '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="100"><script/></svg>',
        ),
      ),
    ).rejects.toMatchObject({ fields: { logo: ['errors.partner.logo_invalid'] } });
  });
});
