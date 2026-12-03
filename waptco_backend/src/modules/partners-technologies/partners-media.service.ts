import { HttpStatus, Injectable } from '@nestjs/common';
import sharp from 'sharp';
import { SaxesParser } from 'saxes';
import path from 'path';
import { AppException } from '../../common/errors/app.exception';
import { SettingsMediaService, safeSvg } from '../settings/settings-media.service';
@Injectable()
export class PartnersMediaService {
  constructor(private readonly media: SettingsMediaService) {}
  async prepare(file: Express.Multer.File) {
    const extension = path.extname(file.originalname).toLowerCase();
    const formats: Record<string, { mime: string[]; format: string; ext: string }> = {
      '.png': { mime: ['image/png'], format: 'png', ext: '.png' },
      '.jpg': { mime: ['image/jpeg', 'image/jpg'], format: 'jpeg', ext: '.jpg' },
      '.jpeg': { mime: ['image/jpeg', 'image/jpg'], format: 'jpeg', ext: '.jpg' },
      '.jfif': { mime: ['image/jpeg', 'image/jpg', 'image/pjpeg'], format: 'jpeg', ext: '.jpg' },
      '.webp': { mime: ['image/webp'], format: 'webp', ext: '.webp' },
      '.svg': { mime: ['image/svg+xml'], format: 'svg', ext: '.svg' },
    };
    const expected = formats[extension];
    const mime = (file.mimetype || '').toLowerCase();
    if (!expected || (mime && mime !== 'application/octet-stream' && !expected.mime.includes(mime)))
      throw new AppException('VALIDATION_ERROR', HttpStatus.BAD_REQUEST, { logo: ['errors.partner.logo_format'] });
    try {
      if (!file.buffer?.length) throw new Error('Invalid image');
      if (file.buffer.length > 5 * 1024 * 1024) throw new Error('Image is larger than 5 MB.');
      if (expected.format === 'svg') {
        const data = safeSvg(file.buffer);
        let width: string | undefined;
        let viewBox: string | undefined;
        const parser = new SaxesParser();
        let root = false;
        parser.on('opentag', (tag) => {
          if (!root) {
            root = true;
            width = String(tag.attributes.width ?? '');
            viewBox = String(tag.attributes.viewBox ?? '');
          }
        });
        parser.write(data.toString('utf8')).close();
        const match = /^(\d+(?:\.\d+)?)(?:px)?$/.exec(width ?? '');
        const vb = (viewBox ?? '').trim().split(/[\s,]+/).map(Number);
        const w = match ? Number(match[1]) : !width && vb.length === 4 && vb.every(Number.isFinite) ? vb[2] : 0;
        if (w < 400) throw new Error('Logo must be at least 400 pixels wide.');
        await sharp(data, { density: 72, limitInputPixels: 40000000, failOn: 'error' }).resize({ width: 400 }).png().toBuffer();
        return { data, ext: '.svg' };
      }
      const image = sharp(file.buffer, { failOn: 'error', limitInputPixels: 40000000 });
      const metadata = await image.metadata();
      if (metadata.format !== expected.format) throw new Error('Invalid image');
      if (!metadata.width || metadata.width < 400) throw new Error('Logo must be at least 400 pixels wide.');
      const data = await image.toFormat(expected.format as 'png' | 'jpeg' | 'webp').toBuffer();
      if (data.length > 5 * 1024 * 1024) throw new Error('Image is larger than 5 MB.');
      return { data, ext: expected.ext };
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      const key = message.startsWith('Image is larger') ? 'errors.partner.logo_size'
        : message.includes('400 pixels') ? 'errors.partner.logo_width'
        : message.includes('transparent background') ? 'errors.partner.logo_transparency'
        : 'errors.partner.logo_invalid';
      throw new AppException('VALIDATION_ERROR', HttpStatus.BAD_REQUEST, { logo: [key] });
    }
  }
  write(data: Buffer, ext: string) {
    return this.media.write(data, ext);
  }
  remove(url: string) {
    return this.media.remove(url);
  }
}
