jest.mock('@nestjs/config', () => ({ ConfigService: class {} }));
import sharp from 'sharp';
import { ConfigService } from '@nestjs/config';
import { safeSvg, SettingsMediaService } from './settings-media.service';
const media = new SettingsMediaService({
  get: () => './public/uploads',
} as unknown as ConfigService);
function file(
  buffer: Buffer,
  filename: string,
  mime: string,
): Express.Multer.File {
  return {
    buffer,
    originalname: filename,
    mimetype: mime,
    size: buffer.length,
  } as Express.Multer.File;
}
describe('settings image verification', () => {
  it('accepts safe SVG and rejects scripts, remote references and XML entities', () => {
    expect(
      safeSvg(
        Buffer.from(
          '<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0"/></svg>',
        ),
      ),
    ).toBeInstanceOf(Buffer);
    for (const bad of [
      '<svg><script>alert(1)</script></svg>',
      '<svg onload="alert(1)"></svg>',
      '<!DOCTYPE svg [<!ENTITY x SYSTEM "file:///etc/passwd">]><svg>&x;</svg>',
      '<svg><image href="https://evil.example/x"/></svg>',
    ])
      expect(() => safeSvg(Buffer.from(bad))).toThrow();
  });
  it('checks real raster formats, transparency and exact dimensions', async () => {
    const png = await sharp({
      create: {
        width: 512,
        height: 512,
        channels: 4,
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      },
    })
      .png()
      .toBuffer();
    await expect(
      media.prepare('favicon', file(png, 'icon.png', 'image/png')),
    ).resolves.toBeDefined();
    await expect(
      media.prepare('headerLogo', file(png, 'logo.png', 'image/png')),
    ).resolves.toBeDefined();
    await expect(
      media.prepare('defaultShareImage', file(png, 'share.png', 'image/png')),
    ).rejects.toThrow('1200');
    await expect(
      media.prepare(
        'favicon',
        file(Buffer.from('not a png'), 'icon.png', 'image/png'),
      ),
    ).rejects.toThrow();
    await expect(
      media.prepare(
        'favicon',
        file(Buffer.alloc(5 * 1024 * 1024 + 1), 'icon.png', 'image/png'),
      ),
    ).rejects.toThrow('5 MB');
  });
});
