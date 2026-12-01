import { HttpStatus } from '@nestjs/common';
import { imageSize } from 'image-size';
import { extname } from 'path';
import { AppException } from '../errors/app.exception';

const RASTER_FORMATS: Record<
  string,
  { extensions: string[]; mimes: string[] }
> = {
  jpg: { extensions: ['.jpg', '.jpeg'], mimes: ['image/jpeg'] },
  png: { extensions: ['.png'], mimes: ['image/png'] },
  webp: { extensions: ['.webp'], mimes: ['image/webp'] },
  gif: { extensions: ['.gif'], mimes: ['image/gif'] },
  bmp: {
    extensions: ['.bmp'],
    mimes: ['image/bmp', 'image/x-bmp', 'image/x-ms-bmp'],
  },
};

/** All three independent claims (content, extension, MIME) must agree. */
export function assertRasterImage(file: Express.Multer.File): void {
  try {
    const b = file.buffer;
    const ext = extname(file.originalname).toLowerCase();
    const mime = file.mimetype;
    // Gate the parser by both declared format and signature. In particular,
    // never pass arbitrary JXL, HEIF or ICNS content into image-size.
    const matchingSignature =
      (mime === 'image/jpeg' &&
        ['.jpg', '.jpeg'].includes(ext) &&
        b.length >= 3 &&
        b[0] === 0xff &&
        b[1] === 0xd8 &&
        b[2] === 0xff) ||
      (mime === 'image/png' &&
        ext === '.png' &&
        b.length >= 8 &&
        b
          .subarray(0, 8)
          .equals(
            Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
          )) ||
      (mime === 'image/webp' &&
        ext === '.webp' &&
        b.length >= 12 &&
        b.toString('ascii', 0, 4) === 'RIFF' &&
        b.toString('ascii', 8, 12) === 'WEBP') ||
      (mime === 'image/gif' &&
        ext === '.gif' &&
        b.length >= 6 &&
        ['GIF87a', 'GIF89a'].includes(b.toString('ascii', 0, 6))) ||
      (['image/bmp', 'image/x-bmp', 'image/x-ms-bmp'].includes(mime) &&
        ext === '.bmp' &&
        b.length >= 2 &&
        b.toString('ascii', 0, 2) === 'BM');
    if (!matchingSignature) throw new Error('Invalid image signature');
    const info = imageSize(b);
    const rule = info.type && RASTER_FORMATS[info.type];
    if (
      !rule ||
      !info.width ||
      !info.height ||
      !rule.extensions.includes(extname(file.originalname).toLowerCase()) ||
      !rule.mimes.includes(file.mimetype)
    )
      throw new Error('Invalid image');
  } catch {
    throw new AppException(
      'UNSUPPORTED_FILE_TYPE',
      HttpStatus.UNSUPPORTED_MEDIA_TYPE,
    );
  }
}
