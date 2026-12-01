import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { promises as fs } from 'fs';
import path from 'path';
import sharp from 'sharp';
import { SaxesParser } from 'saxes';

export const BRAND_FIELDS = [
  'headerLogo',
  'footerLogo',
  'favicon',
  'defaultShareImage',
] as const;
export type BrandField = (typeof BRAND_FIELDS)[number];
const svgTags = new Set([
  'svg',
  'g',
  'path',
  'rect',
  'circle',
  'ellipse',
  'line',
  'polyline',
  'polygon',
  'defs',
  'lineargradient',
  'radialgradient',
  'stop',
  'title',
  'desc',
]);
const svgAttrs = new Set([
  'xmlns',
  'viewbox',
  'width',
  'height',
  'x',
  'y',
  'x1',
  'y1',
  'x2',
  'y2',
  'cx',
  'cy',
  'r',
  'rx',
  'ry',
  'd',
  'points',
  'fill',
  'fill-rule',
  'stroke',
  'stroke-width',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-miterlimit',
  'opacity',
  'fill-opacity',
  'stroke-opacity',
  'transform',
  'offset',
  'stop-color',
  'stop-opacity',
  'gradientunits',
  'gradienttransform',
  'version',
  'preserveaspectratio',
]);
export function safeSvg(buffer: Buffer): Buffer {
  const source = new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  if (/<!DOCTYPE|<!ENTITY|<\?[^x]|<\?xml-stylesheet/i.test(source))
    throw new Error('Unsafe SVG');
  const parser = new SaxesParser({ xmlns: false });
  let root = '';
  let depth = 0;
  parser.on('opentag', (tag) => {
    const name = tag.name.toLowerCase();
    if (!depth) root = name;
    depth++;
    if (!svgTags.has(name)) throw new Error('Unsafe SVG element');
    for (const [key, val] of Object.entries(tag.attributes)) {
      const attr = key.toLowerCase(),
        value = String(val);
      if (
        !svgAttrs.has(attr) ||
        (/url\s*\(|javascript:|data:|https?:|\/\/|[<>]/i.test(value) &&
          !(attr === 'xmlns' && value === 'http://www.w3.org/2000/svg'))
      )
        throw new Error('Unsafe SVG attribute');
    }
  });
  parser.on('closetag', () => {
    depth--;
  });
  parser.on('doctype', () => {
    throw new Error('Unsafe SVG doctype');
  });
  parser.write(source).close();
  if (root !== 'svg') throw new Error('Invalid SVG root');
  return Buffer.from(source, 'utf8');
}
@Injectable()
export class SettingsMediaService {
  private readonly root: string;
  constructor(config: ConfigService) {
    this.root = path.resolve(
      config.get<string>('upload.root', './public/uploads'),
    );
  }
  async prepare(
    field: BrandField,
    file: Express.Multer.File,
  ): Promise<{ data: Buffer; ext: string }> {
    if (!file.buffer?.length || file.buffer.length > 5 * 1024 * 1024)
      throw new Error(
        file.buffer?.length
          ? 'Image is larger than 5 MB.'
          : 'Please choose an image file.',
      );
    const ext = path.extname(file.originalname).toLowerCase();
    if (
      (field === 'headerLogo' || field === 'footerLogo') &&
      ext === '.svg' &&
      file.mimetype === 'image/svg+xml'
    )
      return { data: safeSvg(file.buffer), ext: '.svg' };
    const allowed =
      field === 'defaultShareImage' ? ['png', 'jpeg', 'webp'] : ['png'];
    const image = sharp(file.buffer, {
      failOn: 'error',
      limitInputPixels: 40000000,
    });
    const meta = await image.metadata();
    if (
      !meta.format ||
      !allowed.includes(meta.format) ||
      !['image/png', 'image/jpeg', 'image/webp'].includes(file.mimetype) ||
      (meta.format === 'png' &&
        (ext !== '.png' || file.mimetype !== 'image/png')) ||
      (meta.format === 'jpeg' &&
        (!['.jpg', '.jpeg'].includes(ext) || file.mimetype !== 'image/jpeg')) ||
      (meta.format === 'webp' &&
        (ext !== '.webp' || file.mimetype !== 'image/webp'))
    )
      throw new Error('Please choose an image file.');
    if (field === 'favicon' && (meta.width !== 512 || meta.height !== 512))
      throw new Error('Image must be 512 × 512 pixels.');
    if (
      field === 'defaultShareImage' &&
      (meta.width !== 1200 || meta.height !== 630)
    )
      throw new Error('Image must be 1200 × 630 pixels.');
    if (field === 'headerLogo' || field === 'footerLogo') {
      if (!meta.hasAlpha)
        throw new Error('Logo must have a transparent background.');
      const alpha = await sharp(file.buffer)
        .ensureAlpha()
        .extractChannel('alpha')
        .raw()
        .toBuffer();
      if (!alpha.some((value) => value < 255))
        throw new Error('Logo must have a transparent background.');
    }
    // Decode the entire image and remove metadata; reject malformed payloads.
    const data = await image.toBuffer();
    if (data.length > 5 * 1024 * 1024)
      throw new Error('Image is larger than 5 MB.');
    return { data, ext: meta.format === 'jpeg' ? '.jpg' : '.' + meta.format };
  }
  async write(data: Buffer, ext: string): Promise<string> {
    const dir = path.join(this.root, 'settings');
    await fs.mkdir(dir, { recursive: true });
    const name = randomUUID() + ext;
    const filename = path.join(dir, name);
    const handle = await fs.open(filename, 'wx');
    try {
      await handle.writeFile(data);
    } catch (error) {
      await handle.close();
      await fs.unlink(filename).catch(() => undefined);
      throw error;
    }
    await handle.close();
    return '/uploads/settings/' + name;
  }
  async remove(url: string): Promise<void> {
    if (!/^\/uploads\/settings\/[0-9a-f-]{36}\.(png|jpg|webp|svg)$/.test(url))
      return;
    await fs
      .unlink(path.join(this.root, 'settings', path.basename(url)))
      .catch((error: NodeJS.ErrnoException) => {
        if (error.code !== 'ENOENT') throw error;
      });
  }
}
