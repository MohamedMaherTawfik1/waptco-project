import { HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { promises as fs } from 'fs';
import * as path from 'path';
import { randomUUID } from 'crypto';
import { AppException } from '../errors/app.exception';
import { assertRasterImage } from './raster-image.util';

const PURPOSE_RULES: Record<
  string,
  { mimes: string[]; exts: string[]; maxBytes: number }
> = {
  logo: {
    mimes: ['image/png', 'image/jpeg', 'image/webp'],
    exts: ['.png', '.jpg', '.jpeg', '.webp'],
    maxBytes: 2_097_152,
  },
  team_image: {
    mimes: ['image/png', 'image/jpeg', 'image/webp'],
    exts: ['.png', '.jpg', '.jpeg', '.webp'],
    maxBytes: 2_097_152,
  },
  image: {
    mimes: [
      'image/png',
      'image/jpeg',
      'image/webp',
      'image/gif',
      'image/bmp',
      'image/x-ms-bmp',
      'image/x-bmp',
    ],
    exts: ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp'],
    maxBytes: 10_485_760, // 10MB
  },
  document: {
    mimes: ['application/pdf'],
    exts: ['.pdf'],
    maxBytes: 10_485_760,
  },
  video: {
    mimes: ['video/mp4'],
    exts: ['.mp4'],
    maxBytes: 52_428_800,
  },
};

/**
 * Validates magic bytes / signatures for uploaded files to prevent spoofed extensions.
 */
function matchesSignature(buffer: Buffer, mime: string, ext: string): boolean {
  if (!buffer || buffer.length < 2) return false;

  // JPEG: FF D8 FF
  if (ext === '.jpg' || ext === '.jpeg' || mime === 'image/jpeg') {
    return (
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    );
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (ext === '.png' || mime === 'image/png') {
    return (
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }

  // GIF: GIF87a or GIF89a
  if (ext === '.gif' || mime === 'image/gif') {
    return (
      buffer.length >= 6 &&
      buffer.subarray(0, 4).toString('ascii') === 'GIF8' &&
      (buffer[4] === 0x37 || buffer[4] === 0x39) &&
      buffer[5] === 0x61
    );
  }

  // WEBP: RIFF at 0..3 and WEBP at 8..11
  if (ext === '.webp' || mime === 'image/webp') {
    return (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }

  // BMP: BM (0x42, 0x4D)
  if (
    ext === '.bmp' ||
    mime === 'image/bmp' ||
    mime === 'image/x-ms-bmp' ||
    mime === 'image/x-bmp'
  ) {
    return buffer.length >= 2 && buffer[0] === 0x42 && buffer[1] === 0x4d;
  }

  // PDF
  if (ext === '.pdf' || mime === 'application/pdf') {
    return (
      buffer.length >= 4 && buffer.subarray(0, 4).toString('ascii') === '%PDF'
    );
  }

  // MP4
  if (ext === '.mp4' || mime === 'video/mp4') {
    return (
      buffer.length >= 8 && buffer.subarray(4, 8).toString('ascii') === 'ftyp'
    );
  }

  return true;
}

@Injectable()
export class DiskStorageService {
  private readonly root: string;
  private readonly appUrl: string;

  constructor(config: ConfigService) {
    const configured = config.get<string>('upload.root', './public/uploads');
    this.root = path.resolve(configured);
    this.appUrl = (config.get<string>('app.url') || '').replace(/\/$/, '');
  }

  /** Relative path only, e.g. `logo/uuid.png` — never includes domain */
  async saveUploadedFile(
    file: Express.Multer.File,
    purpose: string,
    folder = purpose,
  ): Promise<string> {
    if (!file?.buffer?.length) {
      throw new AppException('VALIDATION_ERROR', HttpStatus.BAD_REQUEST, {
        file: ['File is required'],
      });
    }

    const rule = Object.prototype.hasOwnProperty.call(PURPOSE_RULES, purpose)
      ? PURPOSE_RULES[purpose]
      : PURPOSE_RULES.image;
    if (file.size > rule.maxBytes) {
      throw new AppException('FILE_TOO_LARGE', HttpStatus.PAYLOAD_TOO_LARGE);
    }

    const original = file.originalname || 'file';
    const ext = original.includes('.')
      ? original.slice(original.lastIndexOf('.')).toLowerCase()
      : '';
    const mime = file.mimetype || '';

    if (!rule.exts.includes(ext) || !rule.mimes.includes(mime)) {
      throw new AppException(
        'UNSUPPORTED_FILE_TYPE',
        HttpStatus.UNSUPPORTED_MEDIA_TYPE,
      );
    }

    if (mime.startsWith('image/')) assertRasterImage(file);

    // Check content as well as the allowed MIME and extension.
    if (!matchesSignature(file.buffer, mime, ext)) {
      throw new AppException(
        'UNSUPPORTED_FILE_TYPE',
        HttpStatus.UNSUPPORTED_MEDIA_TYPE,
        { file: ['errors.file.invalid_signature'] },
      );
    }

    const safeFolder = String(folder).replace(/[^a-z0-9/_-]/gi, '');
    const storedName = `${randomUUID()}${ext}`;
    const dir = path.join(this.root, safeFolder);
    await fs.mkdir(dir, { recursive: true });

    const absolute = path.normalize(path.join(dir, storedName));
    if (!absolute.startsWith(this.root)) {
      throw new AppException('FORBIDDEN', HttpStatus.FORBIDDEN);
    }

    await fs.writeFile(absolute, file.buffer, { flag: 'wx' });
    return path.posix.join(safeFolder, storedName);
  }

  async deleteByRelativePath(relativePath?: string | null): Promise<void> {
    if (!relativePath) return;
    const absolute = this.resolveAbsolute(relativePath);
    await fs.unlink(absolute).catch(() => undefined);
  }

  resolveAbsolute(relativePath: string): string {
    const absolute = path.normalize(path.join(this.root, relativePath));
    if (!absolute.startsWith(this.root)) {
      throw new AppException('FORBIDDEN', HttpStatus.FORBIDDEN);
    }
    return absolute;
  }

  /** For API responses only — DB must store relative path without domain */
  toPublicUrl(relativePath?: string | null): string | null {
    if (!relativePath) return null;
    return `${this.appUrl}/uploads/${relativePath.replace(/^\/+/, '')}`;
  }
}
