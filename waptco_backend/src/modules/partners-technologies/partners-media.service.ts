import { BadRequestException, Injectable } from '@nestjs/common';
import sharp from 'sharp';
import { SaxesParser } from 'saxes';
import { SettingsMediaService } from '../settings/settings-media.service';
@Injectable()
export class PartnersMediaService {
  constructor(private readonly media: SettingsMediaService) {}
  async prepare(file: Express.Multer.File) {
    try {
      const result = await this.media.prepare('headerLogo', file);
      if (result.ext === '.svg') {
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
        parser.write(result.data.toString('utf8')).close();
        const match = /^(\d+(?:\.\d+)?)(?:px)?$/.exec(width ?? '');
        const vb = (viewBox ?? '')
          .trim()
          .split(/[\s,]+/)
          .map(Number);
        const w = match
          ? Number(match[1])
          : !width && vb.length === 4 && vb.every(Number.isFinite)
            ? vb[2]
            : 0;
        if (w < 400) throw new Error('Logo must be at least 400 pixels wide.');
      } else {
        const metadata = await sharp(result.data).metadata();
        if (!metadata.width || metadata.width < 400)
          throw new Error('Logo must be at least 400 pixels wide.');
      }
      const image = sharp(result.data, {
        density: 72,
        limitInputPixels: 40000000,
      });
      if (result.ext === '.svg') image.resize({ width: 400 });
      const { data, info } = await image
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      let transparent = false;
      for (let i = info.channels - 1; i < data.length; i += info.channels) {
        if (data[i] < 255) {
          transparent = true;
          break;
        }
      }
      if (!transparent)
        throw new Error('Logo must have a transparent background.');
      return result;
    } catch (error) {
      throw new BadRequestException(
        error instanceof Error &&
          /^(Image is larger|Logo must)/.test(error.message)
          ? error.message
          : 'Please choose an image file.',
      );
    }
  }
  write(data: Buffer, ext: string) {
    return this.media.write(data, ext);
  }
  remove(url: string) {
    return this.media.remove(url);
  }
}
