jest.mock('@nestjs/config', () => ({ ConfigService: class {} }));
import sharp from 'sharp';
import { SettingsMediaService } from '../settings/settings-media.service';
import { SolutionsMediaService } from './solutions-media.service';

it('validates image bytes and accepts JPG, PNG, WebP and safe SVG without enforcing dimensions', async () => {
  const service = new SolutionsMediaService({} as SettingsMediaService);
  for (const [format, ext, mimetype] of [
    ['png', 'png', 'image/png'],
    ['jpeg', 'jpg', 'image/jpeg'],
    ['webp', 'webp', 'image/webp'],
  ] as const) {
    const buffer = await sharp({
      create: { width: 2, height: 2, channels: 3, background: '#ffffff' },
    })
      .toFormat(format)
      .toBuffer();
    expect(
      (
        await service.prepare({
          buffer,
          originalname: `image.${ext}`,
          mimetype,
        } as Express.Multer.File)
      ).data.length,
    ).toBeGreaterThan(0);
  }
  const svg = Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2 2"><rect width="2" height="2"/></svg>',
  );
  expect(
    (
      await service.prepare({
        buffer: svg,
        originalname: 'a.svg',
        mimetype: 'image/svg+xml',
      } as Express.Multer.File)
    ).ext,
  ).toBe('.svg');
  await expect(
    service.prepare({
      buffer: Buffer.from('<svg><script/></svg>'),
      originalname: 'a.svg',
      mimetype: 'image/svg+xml',
    } as Express.Multer.File),
  ).rejects.toThrow();
  await expect(
    service.prepare({
      buffer: Buffer.alloc(5 * 1024 * 1024 + 1),
      originalname: 'a.png',
      mimetype: 'image/png',
    } as Express.Multer.File),
  ).rejects.toThrow('Image is larger than 5 MB.');
});
