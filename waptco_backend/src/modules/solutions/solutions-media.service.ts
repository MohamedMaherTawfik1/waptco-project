import { Injectable } from '@nestjs/common';
import path from 'path';
import sharp from 'sharp';
import {
  safeSvg,
  SettingsMediaService,
} from '../settings/settings-media.service';
@Injectable()
export class SolutionsMediaService {
  constructor(private readonly media: SettingsMediaService) {}
  async prepare(file: Express.Multer.File) {
    if (!file.buffer?.length) throw new Error('Please choose an image file.');
    if (file.buffer.length > 5 * 1024 * 1024)
      throw new Error('Image is larger than 5 MB.');
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext === '.svg' && file.mimetype === 'image/svg+xml')
      return { data: safeSvg(file.buffer), ext };
    const img = sharp(file.buffer, {
      failOn: 'error',
      limitInputPixels: 40000000,
    });
    const meta = await img.metadata();
    if (!(
      (meta.format === 'png' &&
        ext === '.png' &&
        file.mimetype === 'image/png') ||
      (meta.format === 'jpeg' &&
        ['.jpg', '.jpeg'].includes(ext) &&
        file.mimetype === 'image/jpeg') ||
      (meta.format === 'webp' &&
        ext === '.webp' &&
        file.mimetype === 'image/webp')
    ))
      throw new Error('Please choose an image file.');
    const data = await img.toBuffer();
    if (data.length > 5 * 1024 * 1024)
      throw new Error('Image is larger than 5 MB.');
    return { data, ext: meta.format === 'jpeg' ? '.jpg' : `.${meta.format}` };
  }
  write(data: Buffer, ext: string) {
    return this.media.write(data, ext);
  }
  remove(url: string) {
    return this.media.remove(url);
  }
}
